'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import DetailModal, { type DetailTarget } from '@/components/tracuu/DetailModal';
import { BHXH_ENABLED, PAGE_SIZE } from '@/lib/config';
import { fmt, fmtNumber, parseLookupCode } from '@/lib/format';
import type { BhxhDebt, ExitBan, Paged, TaxDebt } from '@/lib/types';

export type Tab = 'tax' | 'bhxh' | 'xuatcanh';

type Props = {
  tab: Tab;
  q: string;
  page: number;
  initial: Paged<TaxDebt> | Paged<BhxhDebt> | Paged<ExitBan>;
  initialError: string;
  taxPeriod: string;
};

type AnyRow = TaxDebt | BhxhDebt | ExitBan;

export default function TraCuuClient({ tab, q, page, initial, initialError, taxPeriod }: Props) {
  const router = useRouter();
  const [curTab, setCurTab] = useState<Tab>(tab);
  const [query, setQuery] = useState(q);
  const [curPage, setCurPage] = useState(page);
  const [rows, setRows] = useState<AnyRow[]>(initial.rows as AnyRow[]);
  const [total, setTotal] = useState(initial.total);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError);
  /** Từ khoá ứng với kết quả đang hiển thị (khác `query` trong lúc đang gõ) */
  const [shownQuery, setShownQuery] = useState(q);
  const [target, setTarget] = useState<DetailTarget>(null);
  const firstRender = useRef(true);
  const reqId = useRef(0);
  /** Chữ ký của URL mà giao diện đang phản ánh, để phân biệt URL do chính
   *  component đổi (gõ tìm kiếm) với URL do điều hướng bên ngoài (menu, footer,
   *  nút back/forward của trình duyệt). */
  const urlSig = useRef(`${tab}|${q}|${page}`);
  /** Vừa đồng bộ từ URL nên dữ liệu server gửi kèm đã đúng, khỏi gọi lại API */
  const skipNextFetch = useRef(false);

  const load = useCallback(async (t: Tab, search: string, p: number) => {
    const myId = ++reqId.current;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ tab: t, page: String(p) });
      if (search) params.set('q', search);
      const res = await fetch('/api/lookup?' + params.toString());
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Lỗi tra cứu.');
      if (myId !== reqId.current) return;
      setRows(json.rows as AnyRow[]);
      setTotal(json.total as number);
      setShownQuery(search);
    } catch (e) {
      if (myId !== reqId.current) return;
      setError(e instanceof Error ? e.message : 'Lỗi tra cứu.');
      setRows([]);
      setTotal(0);
    } finally {
      if (myId === reqId.current) setLoading(false);
    }
  }, []);

  // Điều hướng từ bên ngoài (menu Tra cứu, link ở footer, nút back/forward):
  // URL đổi nhưng component không mount lại, nên phải tự nạp lại state theo URL.
  useEffect(() => {
    const sig = `${tab}|${q}|${page}`;
    if (sig === urlSig.current) return;
    urlSig.current = sig;
    skipNextFetch.current = true;
    reqId.current += 1; // huỷ kết quả của request đang chạy dở
    setCurTab(tab);
    setQuery(q);
    setCurPage(page);
    setRows(initial.rows as AnyRow[]);
    setTotal(initial.total);
    setLoading(false);
    setError(initialError);
    setShownQuery(q);
  }, [tab, q, page, initial, initialError]);

  // Gõ tới đâu tìm tới đó (debounce 300ms), đồng bộ URL để chia sẻ được
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (skipNextFetch.current) {
      // state vừa được nạp từ URL, dữ liệu server gửi kèm đã đúng
      skipNextFetch.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void load(curTab, query, curPage);
      const params = new URLSearchParams({ tab: curTab });
      if (query) params.set('q', query);
      if (curPage > 1) params.set('page', String(curPage));
      urlSig.current = `${curTab}|${query}|${curPage > 1 ? curPage : 1}`;
      router.replace('/tra-cuu?' + params.toString(), { scroll: false });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [curTab, query, curPage, load, router]);

  const switchTab = (t: Tab) => {
    if (t === curTab) return;
    setCurTab(t);
    setCurPage(1);
  };

  const onSearchChange = (value: string) => {
    setQuery(value);
    setCurPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const offset = (curPage - 1) * PAGE_SIZE;
  const lookup = parseLookupCode(shownQuery);
  const emptyMessage = error
    ? 'Không tra cứu được, vui lòng thử lại sau'
    : lookup.kind === 'invalid'
      ? 'Nhập đủ số CCCD (12 số) hoặc mã số thuế (10 hoặc 13 số)'
      : curTab === 'bhxh' && lookup.kind === 'cccd'
        ? 'CCCD ' + lookup.code + ' là cá nhân, không có nợ BHXH'
        : lookup.kind === 'empty'
          ? 'Hiện tại chưa có dữ liệu'
          : 'Hiện tại chưa có dữ liệu về ' + (lookup.kind === 'cccd' ? 'CCCD ' : 'MST ') + lookup.code;
  const countLabel =
    curTab === 'xuatcanh'
      ? 'Tìm thấy ' + fmtNumber(total) + ' cá nhân'
      : 'Tìm thấy ' + fmtNumber(total) + ' kết quả';

  return (
    <>
      <div className="tc-controls">
        <input
          type="text"
          placeholder="Nhập số CCCD hoặc mã số thuế..."
          value={query}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <div className="tc-tabs">
          <div className={'tc-tab' + (curTab === 'tax' ? ' active' : '')} onClick={() => switchTab('tax')}>
            🏦 Nợ thuế
          </div>
          {BHXH_ENABLED ? (
            <div className={'tc-tab' + (curTab === 'bhxh' ? ' active' : '')} onClick={() => switchTab('bhxh')}>
              🛡️ Nợ BHXH
            </div>
          ) : null}
          <div className={'tc-tab' + (curTab === 'xuatcanh' ? ' active' : '')} onClick={() => switchTab('xuatcanh')}>
            ✈️ Cấm xuất cảnh
          </div>
        </div>
      </div>

      <div className="tc-content">
        {curTab === 'xuatcanh' ? (
          <div
            className="xc-notice"
            style={{
              background: 'rgba(224,48,43,.07)',
              border: '1px solid rgba(224,48,43,.2)',
              borderRadius: 12,
              padding: '14px 18px',
              marginBottom: 16,
              fontSize: 13,
              color: 'var(--ink2)',
            }}
          >
            ⚠️ <strong>Lưu ý:</strong> Dữ liệu này là tổng hợp từ các thông báo công khai của Cục Thuế và Cục Xuất nhập
            cảnh. Chỉ mang tính tham khảo. Cập nhật: {taxPeriod}.
            {lookup.kind === 'mst' && rows.length ? ' Kết quả theo mã số thuế có thể được dò theo tên công ty ghi trong lý do.' : ''}
          </div>
        ) : null}

        <div className="result-count">
          {countLabel}
          {query ? ' cho "' + query + '"' : ''}
        </div>

        {error ? <div className="form-msg err">{error}</div> : null}

        <div className="tbl-wrap">
          {curTab === 'tax' ? (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Mã số thuế</th>
                  <th>Tên doanh nghiệp</th>
                  <th>Địa chỉ</th>
                  <th>Số tiền nợ</th>
                  <th>Kỳ</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <LoadingRow cols={6} />
                ) : !rows.length ? (
                  <EmptyRow cols={6} message={emptyMessage} />
                ) : (
                  (rows as TaxDebt[]).map((r, i) => (
                    <tr key={r.id} onClick={() => setTarget({ type: 'tax', id: String(r.id) })}>
                      <td style={{ color: 'var(--ink3)', fontSize: 13 }}>{offset + i + 1}</td>
                      <td>
                        <span className="mono-chip">{r.mst}</span>
                      </td>
                      <td className="name-cell">{r.name}</td>
                      <td className="addr-cell">{r.addr}</td>
                      <td className="amount-cell">{fmt(r.amount)}</td>
                      <td>
                        <span className="badge badge-red">{r.period}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : curTab === 'bhxh' ? (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Mã số thuế</th>
                  <th>Tên doanh nghiệp</th>
                  <th>Địa chỉ</th>
                  <th>Số tiền nợ</th>
                  <th>Số NLĐ</th>
                  <th>Số tháng</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <LoadingRow cols={7} />
                ) : !rows.length ? (
                  <EmptyRow cols={7} message={emptyMessage} />
                ) : (
                  (rows as BhxhDebt[]).map((r, i) => (
                    <tr key={r.id} onClick={() => setTarget({ type: 'bhxh', id: String(r.id) })}>
                      <td style={{ color: 'var(--ink3)', fontSize: 13 }}>{offset + i + 1}</td>
                      <td>
                        <span className="mono-chip">{r.mst}</span>
                      </td>
                      <td className="name-cell">{r.name}</td>
                      <td className="addr-cell">{r.addr}</td>
                      <td className="amount-cell">{fmt(r.amount)}</td>
                      <td style={{ fontWeight: 600 }}>{fmtNumber(r.workers)}</td>
                      <td>
                        <span className="badge badge-teal">{r.months} tháng</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Họ và tên</th>
                  <th>Năm sinh</th>
                  <th>CMND/CCCD</th>
                  <th>Lý do</th>
                  <th>Cơ quan ban hành</th>
                  <th>Hiệu lực</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <LoadingRow cols={7} />
                ) : !rows.length ? (
                  <EmptyRow cols={7} message={emptyMessage} />
                ) : (
                  (rows as ExitBan[]).map((r, i) => (
                    <tr key={r.id} style={{ cursor: 'default' }}>
                      <td style={{ color: 'var(--ink3)', fontSize: 13 }}>{offset + i + 1}</td>
                      <td className="name-cell" style={{ fontWeight: 700 }}>
                        {r.name}
                      </td>
                      <td style={{ fontSize: 13, textAlign: 'center' }}>{r.year}</td>
                      <td>
                        <span className="mono-chip">{r.cmnd}</span>
                      </td>
                      <td style={{ fontSize: 13, maxWidth: 220 }}>{r.reason}</td>
                      <td style={{ fontSize: 12, color: 'var(--ink3)' }}>{r.authority}</td>
                      <td>
                        <span
                          className="badge"
                          style={{ background: 'rgba(224,48,43,.1)', color: 'var(--red)', fontSize: 11 }}
                        >
                          {r.effective}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        {totalPages > 1 ? (
          <div className="tc-pager">
            <button onClick={() => setCurPage(1)} disabled={curPage === 1}>
              «
            </button>
            <button onClick={() => setCurPage((p) => Math.max(1, p - 1))} disabled={curPage === 1}>
              ‹
            </button>
            {pageWindow(curPage, totalPages).map((p) => (
              <button key={p} className={p === curPage ? 'active' : undefined} onClick={() => setCurPage(p)}>
                {p}
              </button>
            ))}
            <button onClick={() => setCurPage((p) => Math.min(totalPages, p + 1))} disabled={curPage === totalPages}>
              ›
            </button>
            <button onClick={() => setCurPage(totalPages)} disabled={curPage === totalPages}>
              »
            </button>
            <span className="pager-info">
              Trang {curPage}/{totalPages}
            </span>
          </div>
        ) : null}
      </div>

      <DetailModal target={target} onClose={() => setTarget(null)} />
    </>
  );
}

function pageWindow(current: number, total: number): number[] {
  const span = 2;
  const start = Math.max(1, Math.min(current - span, total - span * 2));
  const end = Math.min(total, Math.max(current + span, span * 2 + 1));
  const out: number[] = [];
  for (let p = start; p <= end; p += 1) out.push(p);
  return out;
}

function LoadingRow({ cols }: { cols: number }) {
  return (
    <tr style={{ cursor: 'default' }}>
      <td colSpan={cols}>
        <div className="tc-loading">
          <span className="spinner" />
          Đang tra cứu...
        </div>
      </td>
    </tr>
  );
}

function EmptyRow({ cols, message }: { cols: number; message: string }) {
  return (
    <tr style={{ cursor: 'default' }}>
      <td colSpan={cols}>
        <div className="empty-state">
          <div className="es-icon">🔍</div>
          <p>{message}</p>
        </div>
      </td>
    </tr>
  );
}
