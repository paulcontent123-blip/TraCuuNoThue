'use client';

import { useMemo, useState } from 'react';
import { CheckAll, money, PAGE_SIZE, Pager, plain, useSelection } from './shared';
import { headerY, parseBhxhPage, type PdfText } from '@/lib/sources/bhxh-pdf';
import type { BhxhRow } from '@/lib/sources/types';

const CHUNK = 1000;

type Row = BhxhRow & { duplicate: boolean; sameUnit: number; search: string };

/** Cùng đơn vị (tên + địa chỉ) */
const unitKey = (r: BhxhRow) => plain(`${r.name}|${r.address}`);

/** Đọc toàn bộ file PDF ngay trên trình duyệt */
async function readPdf(data: ArrayBuffer, onProgress: (page: number, total: number) => void): Promise<BhxhRow[]> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data }).promise;
  const rows: BhxhRow[] = [];
  try {
    for (let p = 1; p <= doc.numPages; p += 1) {
      const content = await (await doc.getPage(p)).getTextContent();
      const items: PdfText[] = [];
      for (const i of content.items) {
        if ('str' in i) items.push({ str: i.str, x: i.transform[4], y: i.transform[5] });
      }
      if (p === 1 && headerY(items) === null) {
        throw new Error('File không đúng mẫu "danh sách đơn vị chậm đóng" của BHXH TP.HCM (không thấy cột Tên đơn vị).');
      }
      rows.push(...parseBhxhPage(items));
      if (p % 10 === 0 || p === doc.numPages) onProgress(p, doc.numPages);
    }
  } finally {
    void doc.destroy();
  }
  return rows;
}

/** "...11052026.pdf" → "05/2026" */
function periodFromName(name: string): string {
  const m = /(\d{2})(\d{2})(20\d{2})(?=\D*\.pdf$)/i.exec(name.replace(/%20/g, ' '));
  return m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? `${m[2]}/${m[3]}` : '';
}

export default function BhxhSource() {
  const [rows, setRows] = useState<Row[]>([]);
  const [link, setLink] = useState('');
  const [period, setPeriod] = useState('');
  const [replace, setReplace] = useState(false);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);
  const [query, setQuery] = useState('');
  const [agency, setAgency] = useState('');
  const [type, setType] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [minMonths, setMinMonths] = useState('');
  const [dedupe, setDedupe] = useState(true);
  const [page, setPage] = useState(1);
  const { selected, toggle, setMany, clear } = useSelection<number>();

  const agencies = useMemo(() => [...new Set(rows.map((r) => r.agency))].sort((a, b) => a.localeCompare(b, 'vi')), [rows]);
  const duplicates = useMemo(() => rows.filter((r) => r.duplicate).length, [rows]);

  const filtered = useMemo(() => {
    const q = plain(query.trim());
    const amount = Number(minAmount.replace(/\D/g, '')) || 0;
    const months = Number(minMonths) || 0;
    return rows.filter(
      (r) =>
        (!q || r.search.includes(q)) &&
        (!agency || r.agency === agency) &&
        (!type || (type === 'hkd') === r.search.startsWith('ho kinh doanh')) &&
        r.amount >= amount &&
        r.months >= months &&
        (!dedupe || !r.duplicate),
    );
  }, [rows, query, agency, type, minAmount, minMonths, dedupe]);

  const keys = useMemo(() => filtered.map((r) => r.stt), [filtered]);
  const chosen = useMemo(() => rows.filter((r) => selected.has(r.stt)), [rows, selected]);
  const shownPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const shown = filtered.slice((shownPage - 1) * PAGE_SIZE, shownPage * PAGE_SIZE);

  const load = async (source: () => Promise<ArrayBuffer>, filename: string) => {
    setMessage(null);
    try {
      setBusy('Đang tải file...');
      const data = await source();
      setBusy('Đang đọc file...');
      const parsed = await readPdf(data, (p, total) => setBusy(`Đang đọc trang ${p}/${total}...`));
      if (!parsed.length) throw new Error('Không tìm thấy dòng dữ liệu nào trong file.');
      // Chỉ coi là trùng khi MỌI cột giống nhau. Cùng tên và địa chỉ nhưng khác số tiền là
      // các khoản nợ riêng, bỏ đi sẽ mất dữ liệu.
      const units = new Map<string, number>();
      for (const r of parsed) units.set(unitKey(r), (units.get(unitKey(r)) ?? 0) + 1);
      const seen = new Set<string>();
      setRows(
        parsed.map((r) => {
          const full = `${unitKey(r)}|${r.agency}|${r.amount}|${r.months}|${r.workers}`;
          const duplicate = seen.has(full);
          seen.add(full);
          return { ...r, duplicate, sameUnit: units.get(unitKey(r)) ?? 1, search: plain(`${r.name} ${r.address}`) };
        }),
      );
      setPeriod(periodFromName(filename));
      clear();
      setPage(1);
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Không đọc được file.', kind: 'err' });
    } finally {
      setBusy('');
    }
  };

  const loadLink = () =>
    load(async () => {
      const res = await fetch('/api/admin/sources/bhxh-pdf?url=' + encodeURIComponent(link.trim()), { cache: 'no-store' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Không tải được file.');
      return res.arrayBuffer();
    }, link.trim());

  const commit = async () => {
    if (!period.trim()) {
      setMessage({ text: 'Vui lòng nhập kỳ dữ liệu (ví dụ 05/2026) trước khi ghi.', kind: 'err' });
      return;
    }
    const warning = replace
      ? '\n\n⚠️ TOÀN BỘ dữ liệu nợ BHXH đang có sẽ bị xoá và thay bằng các dòng này.'
      : '\n\nDữ liệu được THÊM vào; nếu kỳ này đã nhập rồi sẽ bị trùng.';
    if (!window.confirm(`Ghi ${money(chosen.length)} đơn vị, kỳ ${period.trim()}?${warning}`)) return;
    setMessage(null);
    let stamp = '';
    let done = 0;
    try {
      for (let i = 0; i < chosen.length; i += CHUNK) {
        setBusy(`Đang ghi ${money(done)}/${money(chosen.length)}...`);
        const chunk = chosen.slice(i, i + CHUNK).map((r) => ({
          stt: r.stt,
          agency: r.agency,
          name: r.name,
          address: r.address,
          workers: r.workers,
          months: r.months,
          amount: r.amount,
        }));
        const res = await fetch('/api/admin/sources/commit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            source: 'bhxh',
            rows: chunk,
            period: period.trim(),
            stamp: stamp || undefined,
            last: i + CHUNK >= chosen.length,
            replace,
            totalRows: chosen.length,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || `Lỗi máy chủ (${res.status}).`);
        stamp = json.stamp;
        done += chunk.length;
      }
      clear();
      setMessage({ text: `✓ Đã ghi ${money(done)} đơn vị vào dữ liệu tra cứu BHXH.`, kind: 'ok' });
    } catch (e) {
      setMessage({
        text: `${e instanceof Error ? e.message : 'Không ghi được.'} (mới ghi ${money(done)}/${money(chosen.length)} dòng; dữ liệu cũ chưa bị xoá)`,
        kind: 'err',
      });
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <p className="admin-hint">
        Dán link file PDF &quot;danh sách đơn vị chậm đóng&quot; trên tphcm.baohiemxahoi.gov.vn, hoặc chọn file đã tải về. Nên dùng
        danh sách đầy đủ (từ 3 tháng trở lên).
      </p>
      <div className="src-filters">
        <input
          type="url"
          className="src-grow"
          placeholder="https://tphcm.baohiemxahoi.gov.vn/....pdf"
          value={link}
          onChange={(e) => setLink(e.target.value)}
        />
        <button type="button" className="btn-mini primary" onClick={loadLink} disabled={!!busy || !link.trim()}>
          ⬇ Lấy từ link
        </button>
        <label className="btn-mini">
          📄 Chọn file PDF
          <input
            type="file"
            accept="application/pdf,.pdf"
            hidden
            disabled={!!busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void load(() => file.arrayBuffer(), file.name);
            }}
          />
        </label>
      </div>
      {busy ? (
        <div className="src-bar">
          <span className="spinner" />
          <span className="src-busy">{busy}</span>
        </div>
      ) : null}
      {message ? <div className={'form-msg ' + message.kind}>{message.text}</div> : null}

      {rows.length ? (
        <>
          <div className="src-filters" onChange={() => setPage(1)}>
            <input type="search" placeholder="Tìm tên hoặc địa chỉ..." value={query} onChange={(e) => setQuery(e.target.value)} />
            <select value={agency} onChange={(e) => setAgency(e.target.value)} aria-label="Cơ quan quản lý">
              <option value="">Mọi cơ quan quản lý</option>
              {agencies.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
            <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Loại đơn vị">
              <option value="">Mọi loại đơn vị</option>
              <option value="dn">Doanh nghiệp, tổ chức</option>
              <option value="hkd">Hộ kinh doanh</option>
            </select>
            <input inputMode="numeric" placeholder="Nợ từ (đồng)" value={minAmount} onChange={(e) => setMinAmount(e.target.value)} />
            <input type="number" min={0} placeholder="Nợ từ (tháng)" value={minMonths} onChange={(e) => setMinMonths(e.target.value)} />
            <label>
              <input type="checkbox" checked={dedupe} onChange={(e) => setDedupe(e.target.checked)} /> Lọc trùng ({duplicates})
            </label>
          </div>

          <div className="src-bar">
            <span>
              Đọc được {money(rows.length)} · đang lọc {money(filtered.length)} · đã chọn <b>{money(chosen.length)}</b>
            </span>
            <span className="src-grow" />
            <label>
              Kỳ <input className="src-period" placeholder="05/2026" value={period} onChange={(e) => setPeriod(e.target.value)} />
            </label>
            <label>
              <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} /> Thay thế dữ liệu BHXH cũ
            </label>
            <button type="button" className="btn-mini primary" onClick={commit} disabled={!!busy || !chosen.length}>
              Đưa {money(chosen.length)} mục vào tra cứu
            </button>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table src-table">
              <thead>
                <tr>
                  <th>
                    <CheckAll keys={keys} selected={selected} onChange={(on) => setMany(keys, on)} />
                  </th>
                  <th>Tên đơn vị</th>
                  <th>Cơ quan quản lý</th>
                  <th>Lao động</th>
                  <th>Tháng nợ</th>
                  <th>Số tiền chậm đóng</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.stt} className={r.duplicate ? 'src-old' : ''}>
                    <td>
                      <input type="checkbox" aria-label={`Chọn ${r.name}`} checked={selected.has(r.stt)} onChange={() => toggle(r.stt)} />
                    </td>
                    <td>
                      <b>{r.name}</b>
                      <small>{r.address}</small>
                      {r.sameUnit > 1 ? <small>⚠️ Đơn vị này có {r.sameUnit} dòng với số liệu khác nhau</small> : null}
                    </td>
                    <td>{r.agency}</td>
                    <td>{r.workers}</td>
                    <td>{r.months}</td>
                    <td>{money(r.amount)}</td>
                  </tr>
                ))}
                {!shown.length ? (
                  <tr>
                    <td colSpan={6}>Không có dòng nào khớp bộ lọc.</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <Pager page={shownPage} total={filtered.length} onPage={setPage} />
        </>
      ) : null}
    </div>
  );
}
