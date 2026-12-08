'use client';

import { useMemo, useRef, useState } from 'react';
import { CheckAll, money, PAGE_SIZE, Pager, plain, useSelection } from './shared';
import { NOTICE_LABELS, type CustomsNotice, type NoticeKind } from '@/lib/sources/types';

type Row = CustomsNotice & { superseded: boolean };

const DETAIL_BATCH = 5;

/** Cùng một người = cùng họ tên + MST (hoặc cơ quan). Thông báo cũ hơn bị coi là đã được thay thế. */
function markSuperseded(list: CustomsNotice[]): Row[] {
  const latest = new Map<string, string>();
  const keyOf = (n: CustomsNotice) => (n.name ? `${plain(n.name)}|${n.mst || plain(n.agency)}` : '');
  const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date) || Number(b.id) - Number(a.id));
  for (const n of sorted) {
    const key = keyOf(n);
    if (key && !latest.has(key)) latest.set(key, n.id);
  }
  return sorted.map((n) => ({ ...n, superseded: !!keyOf(n) && latest.get(keyOf(n)) !== n.id }));
}

/** Chỉ ghi được thông báo tạm hoãn / gia hạn / huỷ bỏ và đã đọc được họ tên */
const canImport = (n: Row) => !!n.name && !n.superseded && (n.kind === 'hoan' || n.kind === 'giahan' || n.kind === 'huy');

async function call(url: string, init?: RequestInit) {
  const res = await fetch(url, { cache: 'no-store', ...init });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Lỗi máy chủ (${res.status}).`);
  return json;
}

const postJson = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export default function CustomsSource() {
  const [notices, setNotices] = useState<CustomsNotice[]>([]);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'' | NoticeKind>('');
  const [agency, setAgency] = useState('');
  const [latestOnly, setLatestOnly] = useState(true);
  const [readyOnly, setReadyOnly] = useState(false);
  const [newOnly, setNewOnly] = useState(true);
  const [page, setPage] = useState(1);
  const stop = useRef(false);
  const { selected, toggle, setMany, clear } = useSelection<string>();

  const rows = useMemo(() => markSuperseded(notices), [notices]);
  const agencies = useMemo(() => [...new Set(notices.map((n) => n.agency))].sort(), [notices]);

  const filtered = useMemo(() => {
    const q = plain(query.trim());
    return rows.filter(
      (n) =>
        (!q || plain(`${n.name} ${n.company} ${n.mst} ${n.number} ${n.title}`).includes(q)) &&
        (!kind || n.kind === kind) &&
        (!agency || n.agency === agency) &&
        (!latestOnly || !n.superseded) &&
        (!readyOnly || canImport(n)) &&
        (!newOnly || !n.imported),
    );
  }, [rows, query, kind, agency, latestOnly, readyOnly, newOnly]);

  const selectable = filtered.filter(canImport).map((n) => n.id);
  const chosen = rows.filter((n) => selected.has(n.id) && canImport(n));
  const shownPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const shown = filtered.slice((shownPage - 1) * PAGE_SIZE, shownPage * PAGE_SIZE);

  /** Mở từng thông báo để bổ sung họ tên, năm sinh, số tiền... */
  const loadDetails = async (list: CustomsNotice[]) => {
    const todo = list.filter((n) => !n.detailed && n.kind !== 'khac').map((n) => n.id);
    for (let i = 0; i < todo.length && !stop.current; i += DETAIL_BATCH) {
      setBusy(`Đang đọc chi tiết ${Math.min(i + DETAIL_BATCH, todo.length)}/${todo.length} thông báo...`);
      const { details } = await call('/api/admin/sources/hai-quan', postJson({ ids: todo.slice(i, i + DETAIL_BATCH) }));
      const byId = new Map((details as CustomsNotice[]).map((d) => [d.id, d]));
      setNotices((prev) =>
        prev.map((n) => {
          const d = byId.get(n.id);
          if (!d) return n;
          return {
            ...n,
            // Ưu tiên tên trong tiêu đề; chỉ dùng tên trong toàn văn khi tiêu đề không có
            name: n.name || d.name || '',
            birthYear: d.birthYear || '',
            company: n.company || d.company || '',
            mst: n.mst || d.mst || '',
            amount: d.amount || 0,
            effectiveFrom: d.effectiveFrom || '',
            detailed: true,
          };
        }),
      );
    }
  };

  const run = async (work: () => Promise<void>) => {
    setMessage(null);
    stop.current = false;
    try {
      await work();
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Có lỗi xảy ra.', kind: 'err' });
    } finally {
      setBusy('');
    }
  };

  const load = () =>
    run(async () => {
      setBusy('Đang mở cổng Hải quan...');
      const { notices: list } = await call('/api/admin/sources/hai-quan');
      setNotices(list as CustomsNotice[]);
      clear();
      setPage(1);
      await loadDetails(list as CustomsNotice[]);
    });

  const commit = () =>
    run(async () => {
      const add = chosen.filter((n) => n.kind !== 'huy').length;
      const del = chosen.length - add;
      const parts = [add ? `thêm ${add} người vào danh sách tạm hoãn` : '', del ? `GỠ ${del} người có thông báo huỷ bỏ` : ''];
      if (!window.confirm(`Xác nhận ${parts.filter(Boolean).join(' và ')}?\nDữ liệu sẽ hiện trên trang tra cứu công khai.`)) return;
      setBusy('Đang ghi vào dữ liệu tra cứu...');
      const result = await call('/api/admin/sources/commit', postJson({ source: 'hai-quan', notices: chosen }));
      const done = new Set(chosen.map((n) => n.id));
      setNotices((prev) => prev.map((n) => (done.has(n.id) ? { ...n, imported: true } : n)));
      clear();
      setMessage({ text: `✓ Đã thêm ${result.inserted} dòng, gỡ ${result.removed} dòng.`, kind: 'ok' });
    });

  return (
    <div>
      <p className="admin-hint">
        Lấy 100 thông báo tạm hoãn xuất cảnh mới nhất từ cổng Hải quan (mất vài phút). Chỉ chạy khi web mở trên máy có Chrome.
        Một số cơ quan chỉ đăng file PDF nên không đọc được họ tên: bấm &quot;Xem&quot; để kiểm tra bản gốc.
      </p>
      <div className="src-bar">
        <button type="button" className="btn-mini primary" onClick={load} disabled={!!busy}>
          {notices.length ? '↻ Lấy lại' : '⬇ Lấy dữ liệu'}
        </button>
        {busy ? (
          <>
            <span className="spinner" />
            <span className="src-busy">{busy}</span>
            <button type="button" className="btn-mini" onClick={() => (stop.current = true)}>
              Dừng
            </button>
          </>
        ) : null}
      </div>
      {message ? <div className={'form-msg ' + message.kind}>{message.text}</div> : null}

      {notices.length ? (
        <>
          <div className="src-filters" onChange={() => setPage(1)}>
            <input type="search" placeholder="Tìm tên, công ty, MST, số TB..." value={query} onChange={(e) => setQuery(e.target.value)} />
            <select value={kind} onChange={(e) => setKind(e.target.value as '' | NoticeKind)} aria-label="Loại thông báo">
              <option value="">Mọi loại thông báo</option>
              {Object.entries(NOTICE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            <select value={agency} onChange={(e) => setAgency(e.target.value)} aria-label="Cơ quan ban hành">
              <option value="">Mọi cơ quan</option>
              {agencies.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
            <label>
              <input type="checkbox" checked={latestOnly} onChange={(e) => setLatestOnly(e.target.checked)} /> Lọc trùng (giữ bản
              mới nhất)
            </label>
            <label>
              <input type="checkbox" checked={newOnly} onChange={(e) => setNewOnly(e.target.checked)} /> Chưa nhập
            </label>
            <label>
              <input type="checkbox" checked={readyOnly} onChange={(e) => setReadyOnly(e.target.checked)} /> Chỉ dòng ghi được
            </label>
          </div>

          <div className="src-bar">
            <span>
              Hiện {filtered.length}/{rows.length} · ghi được {selectable.length} · đã chọn <b>{chosen.length}</b>
            </span>
            <button type="button" className="btn-mini primary" onClick={commit} disabled={!!busy || !chosen.length}>
              Đưa {chosen.length} mục vào tra cứu
            </button>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table src-table">
              <thead>
                <tr>
                  <th>
                    <CheckAll keys={selectable} selected={selected} onChange={(on) => setMany(selectable, on)} />
                  </th>
                  <th>Họ tên</th>
                  <th>Công ty / MST</th>
                  <th>Loại</th>
                  <th>Số tiền nợ</th>
                  <th>Thông báo</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((n) => (
                  <tr key={n.id} className={n.superseded ? 'src-old' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Chọn ${n.name || n.number}`}
                        checked={selected.has(n.id) && canImport(n)}
                        disabled={!canImport(n)}
                        onChange={() => toggle(n.id)}
                      />
                    </td>
                    <td>
                      {n.name ? <b>{n.name}</b> : <span className="src-missing">Chưa đọc được</span>}
                      {n.birthYear ? <small>Sinh {n.birthYear}</small> : null}
                    </td>
                    <td>
                      {n.company || '—'}
                      {n.mst ? <small>MST {n.mst}</small> : null}
                    </td>
                    <td>
                      <span className={'src-tag ' + n.kind}>{NOTICE_LABELS[n.kind]}</span>
                      {n.superseded ? <small>Đã có bản mới hơn</small> : null}
                      {n.imported ? <small>✓ Đã nhập</small> : null}
                    </td>
                    <td>{n.amount ? money(n.amount) : '—'}</td>
                    <td>
                      <a href={n.url} target="_blank" rel="noreferrer">
                        {n.number} · Xem
                      </a>
                      <small>
                        {n.date.split('-').reverse().join('/')} · {n.agency}
                      </small>
                    </td>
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
