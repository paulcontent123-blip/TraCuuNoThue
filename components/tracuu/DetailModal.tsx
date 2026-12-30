'use client';

import { useEffect, useState } from 'react';
import { BHXH_ENABLED } from '@/lib/config';
import { fmt, fmtNumber, fmtVnd } from '@/lib/format';
import type { BhxhDebt, TaxDebt } from '@/lib/types';

export type DetailTarget = { type: 'tax' | 'bhxh'; id: string } | null;

type Cross<T> = { checked: boolean; matches: T[] };

type DetailData =
  | { type: 'tax'; record: TaxDebt; cross: Cross<BhxhDebt> }
  | { type: 'bhxh'; record: BhxhDebt; cross: Cross<TaxDebt> };

export default function DetailModal({ target, onClose }: { target: DetailTarget; onClose: () => void }) {
  const [data, setData] = useState<DetailData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!target) {
      setData(null);
      setError('');
      return;
    }
    let alive = true;
    setLoading(true);
    setData(null);
    setError('');
    fetch(`/api/lookup/detail?type=${target.type}&id=${encodeURIComponent(target.id)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Không tải được chi tiết.');
        return json as DetailData;
      })
      .then((json) => {
        if (alive) setData(json);
      })
      .catch((e: unknown) => {
        if (alive) setError(e instanceof Error ? e.message : 'Không tải được chi tiết.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [target]);

  return (
    <div
      className={'overlay' + (target ? ' open' : '')}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <button className="modal-close" onClick={onClose}>
          ✕
        </button>
        <div>
          {loading ? (
            <div className="tc-loading">
              <span className="spinner" />
              Đang tải chi tiết...
            </div>
          ) : error ? (
            <div className="form-msg err">{error}</div>
          ) : data?.type === 'tax' ? (
            <TaxDetail record={data.record} cross={data.cross} />
          ) : data?.type === 'bhxh' ? (
            <BhxhDetail record={data.record} cross={data.cross} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function TaxDetail({ record, cross }: { record: TaxDebt; cross: Cross<BhxhDebt> }) {
  return (
    <>
      <h3>{record.name}</h3>
      <span
        className="modal-tag badge-red"
        style={{
          background: 'rgba(224,48,43,.1)',
          color: 'var(--red)',
          marginBottom: 20,
          display: 'inline-block',
          padding: '3px 14px',
          borderRadius: 20,
          fontSize: 12,
          fontWeight: 700,
        }}
      >
        Nợ thuế · {record.period}
      </span>
      <div className="modal-rows">
        <div className="modal-row">
          <span className="mr-label">Mã số thuế</span>
          <span className="mr-val" style={{ fontFamily: 'monospace' }}>
            {record.mst}
          </span>
        </div>
        <div className="modal-row">
          <span className="mr-label">Địa chỉ</span>
          <span className="mr-val">{record.addr}</span>
        </div>
        <div className="modal-row">
          <span className="mr-label">Số tiền nợ</span>
          <span className="mr-val big">{fmt(record.amount)}</span>
        </div>
        <div className="modal-row">
          <span className="mr-label">Số tiền (chi tiết)</span>
          <span className="mr-val">{fmtVnd(record.amount)}</span>
        </div>
        <div className="modal-row">
          <span className="mr-label">Kỳ công bố</span>
          <span className="mr-val">{record.period}</span>
        </div>
        <div className="modal-row">
          <span className="mr-label">Nguồn</span>
          <span className="mr-val">{record.src}</span>
        </div>
      </div>
      {BHXH_ENABLED ? (
        <div className="crosscheck-section">
          <h4>🔍 Đối chiếu nợ BHXH</h4>
          <div className="cc-result">
            {!cross.checked ? (
              <span className="cc-unknown">
                Chưa đối chiếu được: chưa đủ dữ liệu để so khớp.
              </span>
            ) : cross.matches.length ? (
              cross.matches.map((b) => (
                <div key={b.id}>
                  <span className="cc-found">
                    ⚠️ Có nợ BHXH: {b.name} — {fmt(b.amount)}
                  </span>
                </div>
              ))
            ) : (
              <span className="cc-none">Không tìm thấy đơn vị nợ BHXH trùng tên</span>
            )}
            <p className="cc-note">
              Đối chiếu dựa trên tên doanh nghiệp nên chỉ mang tính tham khảo, không thay thế được
              việc kiểm tra tại cơ quan BHXH.
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}

function BhxhDetail({ record, cross }: { record: BhxhDebt; cross: Cross<TaxDebt> }) {
  return (
    <>
      <h3>{record.name}</h3>
      <span
        className="modal-tag"
        style={{
          background: 'rgba(14,158,138,.1)',
          color: 'var(--teal)',
          marginBottom: 20,
          display: 'inline-block',
          padding: '3px 14px',
          borderRadius: 20,
          fontSize: 12,
          fontWeight: 700,
        }}
      >
        Nợ BHXH · {record.period}
      </span>
      <div className="modal-rows">
        <div className="modal-row">
          <span className="mr-label">Mã số thuế</span>
          <span className="mr-val" style={{ fontFamily: 'monospace' }}>
            {record.mst}
          </span>
        </div>
        <div className="modal-row">
          <span className="mr-label">Địa chỉ</span>
          <span className="mr-val">{record.addr}</span>
        </div>
        <div className="modal-row">
          <span className="mr-label">Số tiền nợ</span>
          <span className="mr-val big">{fmt(record.amount)}</span>
        </div>
        <div className="modal-row">
          <span className="mr-label">Số tiền (chi tiết)</span>
          <span className="mr-val">{fmtVnd(record.amount)}</span>
        </div>
        <div className="modal-row">
          <span className="mr-label">Số người lao động</span>
          <span className="mr-val">{fmtNumber(record.workers)} người</span>
        </div>
        <div className="modal-row">
          <span className="mr-label">Số tháng nợ</span>
          <span className="mr-val">{record.months} tháng</span>
        </div>
        <div className="modal-row">
          <span className="mr-label">Cơ quan quản lý</span>
          <span className="mr-val">{record.quanly}</span>
        </div>
        <div className="modal-row">
          <span className="mr-label">Kỳ công bố</span>
          <span className="mr-val">{record.period}</span>
        </div>
      </div>
      <div className="crosscheck-section">
        <h4>🔍 Đối chiếu nợ thuế</h4>
        <div className="cc-result">
          {!cross.checked ? (
            <span className="cc-unknown">
              Chưa đối chiếu được: tên doanh nghiệp quá ngắn để so khớp.
            </span>
          ) : cross.matches.length ? (
            cross.matches.map((t) => (
              <div key={t.id}>
                <span className="cc-found">
                  ⚠️ Có nợ thuế: {t.name} — {fmt(t.amount)} (MST: {t.mst})
                </span>
              </div>
            ))
          ) : (
            <span className="cc-none">Không tìm thấy doanh nghiệp nợ thuế trùng tên</span>
          )}
          <p className="cc-note">
            Đối chiếu dựa trên tên doanh nghiệp nên chỉ mang tính tham khảo, không thay thế được
            việc kiểm tra tại cơ quan thuế.
          </p>
        </div>
      </div>
    </>
  );
}
