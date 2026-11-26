'use client';

import { useEffect, useRef, useState } from 'react';
import { fmtNumber, timeAgo } from '@/lib/format';
import type { Dataset, ImportBatch } from '@/lib/types';

type Preview = {
  dataset: Dataset;
  filename: string;
  headers: string[];
  expectedColumns: string[];
  missingColumns: string[];
  errors: string[];
  duplicatesRemoved: number;
  preview: Record<string, unknown>[];
  validRows: number;
  totalRows: number;
};

const DATASET_OPTIONS: Array<{ value: Dataset; label: string }> = [
  { value: 'tax', label: '🏦 Nợ thuế doanh nghiệp' },
  { value: 'bhxh', label: '🛡️ Nợ BHXH' },
  { value: 'xuatcanh', label: '✈️ Cấm / tạm hoãn xuất cảnh' },
];

const COLUMN_HINTS: Record<Dataset, string> = {
  tax: 'Cột cần có: Mã số thuế, Tên doanh nghiệp, Số tiền nợ, Kỳ (tuỳ chọn: Địa chỉ, Nguồn)',
  bhxh: 'Cột cần có: Tên doanh nghiệp, Số tiền nợ, Kỳ (tuỳ chọn: Địa chỉ, Số NLĐ, Số tháng, Cơ quan quản lý)',
  xuatcanh: 'Cột cần có: Họ và tên (tuỳ chọn: Năm sinh, CMND/CCCD, Lý do, Cơ quan ban hành, Hiệu lực)',
};

export default function ImportTab() {
  const [dataset, setDataset] = useState<Dataset>('tax');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [replace, setReplace] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);
  const [history, setHistory] = useState<ImportBatch[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const loadHistory = async () => {
    try {
      const res = await fetch('/api/admin/import/history', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok) setHistory(json.batches as ImportBatch[]);
    } catch {
      /* bỏ qua */
    }
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  const pick = async (f: File | null) => {
    setFile(f);
    setPreview(null);
    setMessage(null);
    if (!f) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.set('file', f);
      form.set('dataset', dataset);
      const res = await fetch('/api/admin/import/preview', { method: 'POST', body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Không đọc được file.');
      setPreview(json as Preview);
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Không đọc được file.', kind: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const commit = async () => {
    if (!file || !preview) return;
    setBusy(true);
    setMessage(null);
    try {
      const form = new FormData();
      form.set('file', file);
      form.set('dataset', preview.dataset);
      form.set('replace', String(replace));
      const res = await fetch('/api/admin/import/commit', { method: 'POST', body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Không ghi được dữ liệu.');
      setMessage({
        text: `✓ Đã ghi ${fmtNumber(json.inserted)} dòng vào Supabase${json.skipped ? ` (bỏ qua ${json.skipped} dòng lỗi)` : ''}.`,
        kind: 'ok',
      });
      setFile(null);
      setPreview(null);
      if (inputRef.current) inputRef.current.value = '';
      void loadHistory();
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Không ghi được dữ liệu.', kind: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const columns = preview?.preview.length ? Object.keys(preview.preview[0]).filter((k) => k !== 'search_text') : [];

  return (
    <div>
      <h4 style={{ fontSize: 15, fontWeight: 800, color: 'var(--ink1)', marginBottom: 4 }}>
        Nhập dữ liệu từ Excel / CSV
      </h4>
      <p className="admin-hint">
        Chọn loại dữ liệu, tải file lên để xem trước, kiểm tra rồi mới ghi vào Supabase. Hỗ trợ .xlsx và .csv, tối đa
        25MB. Dòng đầu tiên của file phải là tiêu đề cột.
      </p>

      <div className="admin-select-row">
        <select
          value={dataset}
          onChange={(e) => {
            setDataset(e.target.value as Dataset);
            setPreview(null);
            setFile(null);
            if (inputRef.current) inputRef.current.value = '';
          }}
        >
          {DATASET_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="admin-hint" style={{ margin: 0 }}>
          {COLUMN_HINTS[dataset]}
        </span>
      </div>

      <div className="upload-zone" onClick={() => inputRef.current?.click()}>
        <div className="upload-zone-icon">📤</div>
        <h4>{file ? file.name : 'Click để chọn file Excel / CSV'}</h4>
        <p>
          {file
            ? (file.size / 1024 / 1024).toFixed(2) + ' MB — click để chọn file khác'
            : 'Hỗ trợ .xlsx, .csv · Tối đa 25MB'}
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xlsm,.csv,.txt"
        style={{ display: 'none' }}
        onChange={(e) => void pick(e.target.files?.[0] ?? null)}
      />

      {message ? <div className={'form-msg ' + message.kind}>{message.text}</div> : null}

      {busy ? (
        <div className="tc-loading">
          <span className="spinner" />
          Đang xử lý file...
        </div>
      ) : null}

      {preview ? (
        <div style={{ marginTop: 16 }}>
          <div className="import-summary">
            <span className="import-chip">Tổng dòng: {fmtNumber(preview.totalRows)}</span>
            <span className="import-chip ok">Hợp lệ: {fmtNumber(preview.validRows)}</span>
            {preview.totalRows - preview.validRows > 0 ? (
              <span className="import-chip err">Bỏ qua: {fmtNumber(preview.totalRows - preview.validRows)}</span>
            ) : null}
            {preview.duplicatesRemoved > 0 ? (
              <span className="import-chip err">
                Trùng mã số thuế trong file: {fmtNumber(preview.duplicatesRemoved)}
              </span>
            ) : null}
          </div>

          {preview.missingColumns.length ? (
            <div className="form-msg err">
              File thiếu cột bắt buộc: {preview.missingColumns.join(', ')}.
              <br />
              Tiêu đề đọc được: {preview.headers.join(' | ')}
            </div>
          ) : null}

          {preview.errors.length ? (
            <div className="form-msg err">
              {preview.errors.slice(0, 5).map((err) => (
                <div key={err}>{err}</div>
              ))}
              {preview.errors.length > 5 ? <div>... và {preview.errors.length - 5} dòng lỗi khác</div> : null}
            </div>
          ) : null}

          {columns.length ? (
            <>
              <p className="admin-hint">10 dòng đầu sau khi ghép cột:</p>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      {columns.map((c) => (
                        <th key={c}>{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.preview.map((row, i) => (
                      <tr key={i}>
                        {columns.map((c) => (
                          <td key={c}>{String(row[c] ?? '')}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13,
              color: 'var(--ink2)',
              margin: '16px 0',
            }}
          >
            <input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} />
            Xoá toàn bộ dữ liệu cũ của mục này trước khi ghi (dùng khi nhập kỳ công bố mới)
          </label>

          <button className="admin-btn" onClick={commit} disabled={busy || !preview.validRows || !!preview.missingColumns.length}>
            Ghi {fmtNumber(preview.validRows)} dòng vào Supabase
          </button>
        </div>
      ) : null}

      {history.length ? (
        <>
          <h4 style={{ fontSize: 15, fontWeight: 800, color: 'var(--ink1)', margin: '28px 0 12px' }}>Lịch sử nhập</h4>
          <div className="upload-list">
            {history.map((b) => (
              <div className="upload-item" key={b.id}>
                <div className="upload-item-icon">📄</div>
                <div className="upload-item-name">
                  {b.filename}
                  <div style={{ fontSize: 11, color: 'var(--ink3)', fontWeight: 400 }}>
                    {b.dataset} · {timeAgo(b.created_at)} · {b.created_by ?? '—'}
                  </div>
                </div>
                <div className="upload-item-size">{fmtNumber(b.rows_inserted)} dòng</div>
                <span className="upload-item-status">Đã ghi</span>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
