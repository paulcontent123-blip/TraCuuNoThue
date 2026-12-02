'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AccentDot,
  AccentPicker,
  BenefitsEditor,
  ListEditor,
  adminApi,
  type Notice,
} from '@/components/admin/editors';
import type { Accent, AdminModel, AdminPartner, Benefit } from '@/lib/types';

type Draft = {
  id?: number;
  icon: string;
  label: string;
  title: string;
  home_desc: string;
  description: string;
  benefits: Benefit[];
  fit_note: string;
  cta_label: string;
  form_value: string;
  accent: Accent;
};

const EMPTY: Draft = {
  icon: '🤝',
  label: '',
  title: '',
  home_desc: '',
  description: '',
  benefits: [{ icon: '', title: '', desc: '' }],
  fit_note: 'Phù hợp: ',
  cta_label: 'Đăng ký hợp tác →',
  form_value: '',
  accent: 'blue',
};

function toDraft(m: AdminModel): Draft {
  return {
    id: m.id,
    icon: m.icon,
    label: m.label,
    title: m.title,
    home_desc: m.home_desc,
    description: m.description,
    benefits: m.benefits.length ? m.benefits : [{ icon: '', title: '', desc: '' }],
    fit_note: m.fit_note,
    cta_label: m.cta_label,
    form_value: m.form_value,
    accent: m.accent,
  };
}

export default function PartnershipTab() {
  const [models, setModels] = useState<AdminModel[]>([]);
  const [partners, setPartners] = useState<AdminPartner[]>([]);
  const [formOptions, setFormOptions] = useState<string[]>([]);
  const [newPartner, setNewPartner] = useState('');
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const load = useCallback(async () => {
    try {
      const [m, p, lists] = await Promise.all([
        adminApi<{ models: AdminModel[] }>('/api/admin/partnership-models'),
        adminApi<{ partners: AdminPartner[] }>('/api/admin/partners'),
        adminApi<{ partner_form_options: string[] }>('/api/admin/site-lists'),
      ]);
      setModels(m.models);
      setPartners(p.partners);
      setFormOptions(lists.partner_form_options);
    } catch (e) {
      setNotice({ text: e instanceof Error ? e.message : 'Không tải được dữ liệu.', kind: 'err' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (fn: () => Promise<unknown>, okText: string) => {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
      setNotice({ text: okText, kind: 'ok' });
      await load();
      return true;
    } catch (e) {
      setNotice({ text: e instanceof Error ? e.message : 'Thao tác thất bại.', kind: 'err' });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!draft) return;
    const ok = await act(
      () =>
        draft.id
          ? adminApi('/api/admin/partnership-models', 'PUT', draft)
          : adminApi('/api/admin/partnership-models', 'POST', draft),
      draft.id ? '✓ Đã lưu mô hình hợp tác. Trang web đã cập nhật.' : '✓ Đã thêm mô hình mới. Trang web đã cập nhật.',
    );
    if (ok) setDraft(null);
  };

  const removeModel = (m: AdminModel) => {
    if (!window.confirm(`Xoá mô hình "${m.title}"? Thao tác này không hoàn tác được.`)) return;
    void act(() => adminApi('/api/admin/partnership-models?id=' + m.id, 'DELETE'), '✓ Đã xoá mô hình hợp tác.');
  };

  const patch = (next: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...next } : d));

  // ───────────── màn hình sửa một mô hình ─────────────
  if (draft) {
    const options = formOptions.includes(draft.form_value) || !draft.form_value ? formOptions : [...formOptions, draft.form_value];
    return (
      <div>
        <h4 className="tab-title">{draft.id ? 'Sửa mô hình hợp tác' : 'Thêm mô hình hợp tác'}</h4>
        <p className="admin-hint">
          Nội dung hiện ở trang <b>Hợp tác</b> và khối <b>“Mô hình hợp tác đa dạng”</b> ở trang chủ.
        </p>
        {notice ? <div className={'form-msg ' + notice.kind}>{notice.text}</div> : null}

        <div className="admin-form wide">
          <div className="form-row-3">
            <div className="form-group" style={{ maxWidth: 110 }}>
              <label>Biểu tượng</label>
              <input type="text" value={draft.icon} maxLength={8} onChange={(e) => patch({ icon: e.target.value })} placeholder="⚖️" />
            </div>
            <div className="form-group">
              <label>Nhãn nhỏ phía trên tiêu đề</label>
              <input type="text" value={draft.label} onChange={(e) => patch({ label: e.target.value })} placeholder="Hợp tác nghề nghiệp" />
            </div>
            <div className="form-group">
              <label>Màu nhấn</label>
              <AccentPicker value={draft.accent} onChange={(accent) => patch({ accent })} />
            </div>
          </div>
          <div className="form-group">
            <label>Tiêu đề *</label>
            <input type="text" value={draft.title} onChange={(e) => patch({ title: e.target.value })} placeholder="Dịch vụ thuế, pháp lý & kiểm toán" />
          </div>
          <div className="form-group">
            <label>Mô tả ngắn (thẻ ở trang chủ)</label>
            <textarea rows={2} value={draft.home_desc} onChange={(e) => patch({ home_desc: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Mô tả đầy đủ (trang Hợp tác)</label>
            <textarea rows={3} value={draft.description} onChange={(e) => patch({ description: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Các lợi ích</label>
            <BenefitsEditor benefits={draft.benefits} onChange={(benefits) => patch({ benefits })} />
          </div>
          <div className="form-group">
            <label>Dòng “Phù hợp với...”</label>
            <input type="text" value={draft.fit_note} onChange={(e) => patch({ fit_note: e.target.value })} />
          </div>
          <div className="form-row-2">
            <div className="form-group">
              <label>Nhãn nút đăng ký</label>
              <input type="text" value={draft.cta_label} onChange={(e) => patch({ cta_label: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Hình thức điền sẵn vào form khi bấm nút</label>
              <select value={draft.form_value} onChange={(e) => patch({ form_value: e.target.value })}>
                <option value="">(Không điền sẵn)</option>
                {options.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="admin-btn" onClick={save} disabled={busy}>
              {busy ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
            <button type="button" className="btn-mini" onClick={() => { setDraft(null); setNotice(null); }} disabled={busy}>
              Huỷ
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ───────────── màn hình danh sách ─────────────
  return (
    <div>
      <div className="tab-head">
        <div>
          <h4 className="tab-title">Quản lý Hợp tác</h4>
          <p className="admin-hint" style={{ margin: 0 }}>
            Mô hình hợp tác, đối tác và lựa chọn trong form. Lưu xong trang web cập nhật ngay.
          </p>
        </div>
        <div className="tab-head-actions">
          <a className="btn-mini" href="/hop-tac" target="_blank" rel="noreferrer">
            Xem trang ↗
          </a>
          <button type="button" className="btn-mini primary" onClick={() => { setNotice(null); setDraft({ ...EMPTY }); }}>
            + Thêm mô hình
          </button>
        </div>
      </div>

      {notice ? <div className={'form-msg ' + notice.kind}>{notice.text}</div> : null}

      {loading ? (
        <div className="tc-loading">
          <span className="spinner" />
          Đang tải...
        </div>
      ) : (
        <>
          <h4 className="tab-title" style={{ fontSize: 14 }}>Mô hình hợp tác</h4>
          {!models.length ? (
            <div className="empty-state">
              <div className="es-icon">🤝</div>
              <p>Chưa có mô hình nào. Bấm “Thêm mô hình” để tạo.</p>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th style={{ width: 44 }}>#</th>
                    <th>Mô hình</th>
                    <th style={{ width: 110 }}>Trạng thái</th>
                    <th style={{ width: 250 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {models.map((m, i) => (
                    <tr key={m.id} className={m.is_active ? '' : 'row-off'}>
                      <td style={{ fontWeight: 700 }}>{i + 1}</td>
                      <td>
                        <div className="row-title">
                          <span>{m.icon}</span> <AccentDot accent={m.accent} /> {m.title}
                        </div>
                        <div className="row-sub">{m.label} · {m.benefits.length} lợi ích</div>
                      </td>
                      <td>{m.is_active ? '✅ Đang hiện' : '🚫 Đang ẩn'}</td>
                      <td>
                        <div className="admin-row-actions">
                          <button type="button" className="btn-mini" disabled={busy || i === 0} title="Lên" onClick={() => act(() => adminApi('/api/admin/partnership-models', 'PATCH', { id: m.id, move: 'up' }), '✓ Đã đổi thứ tự.')}>
                            ↑
                          </button>
                          <button type="button" className="btn-mini" disabled={busy || i === models.length - 1} title="Xuống" onClick={() => act(() => adminApi('/api/admin/partnership-models', 'PATCH', { id: m.id, move: 'down' }), '✓ Đã đổi thứ tự.')}>
                            ↓
                          </button>
                          <button type="button" className="btn-mini" disabled={busy} onClick={() => { setNotice(null); setDraft(toDraft(m)); }}>
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="btn-mini"
                            disabled={busy}
                            onClick={() => act(() => adminApi('/api/admin/partnership-models', 'PATCH', { id: m.id, is_active: !m.is_active }), m.is_active ? '✓ Đã ẩn mô hình.' : '✓ Đã hiện mô hình.')}
                          >
                            {m.is_active ? 'Ẩn' : 'Hiện'}
                          </button>
                          <button type="button" className="btn-mini danger" disabled={busy} onClick={() => removeModel(m)}>
                            Xoá
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="tab-section">
            <h4 className="tab-title" style={{ fontSize: 14 }}>Đối tác (dải logo chạy ở trang chủ)</h4>
            <p className="admin-hint">Sửa tên trực tiếp rồi bấm ra ngoài ô để lưu.</p>
            <div className="partner-list">
              {partners.map((p, i) => (
                <div className={'le-row' + (p.is_active ? '' : ' row-off')} key={p.id}>
                  <input
                    type="text"
                    defaultValue={p.name}
                    key={p.id + ':' + p.name}
                    maxLength={120}
                    onBlur={(e) => {
                      const value = e.target.value.trim();
                      if (value && value !== p.name) {
                        void act(() => adminApi('/api/admin/partners', 'PATCH', { id: p.id, name: value }), '✓ Đã đổi tên đối tác.');
                      } else if (!value) {
                        e.target.value = p.name;
                      }
                    }}
                  />
                  <button type="button" className="btn-mini" disabled={busy || i === 0} onClick={() => act(() => adminApi('/api/admin/partners', 'PATCH', { id: p.id, move: 'up' }), '✓ Đã đổi thứ tự.')}>
                    ↑
                  </button>
                  <button type="button" className="btn-mini" disabled={busy || i === partners.length - 1} onClick={() => act(() => adminApi('/api/admin/partners', 'PATCH', { id: p.id, move: 'down' }), '✓ Đã đổi thứ tự.')}>
                    ↓
                  </button>
                  <button type="button" className="btn-mini" disabled={busy} onClick={() => act(() => adminApi('/api/admin/partners', 'PATCH', { id: p.id, is_active: !p.is_active }), p.is_active ? '✓ Đã ẩn đối tác.' : '✓ Đã hiện đối tác.')}>
                    {p.is_active ? 'Ẩn' : 'Hiện'}
                  </button>
                  <button
                    type="button"
                    className="btn-mini danger"
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(`Xoá đối tác "${p.name}"?`)) {
                        void act(() => adminApi('/api/admin/partners?id=' + p.id, 'DELETE'), '✓ Đã xoá đối tác.');
                      }
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <div className="le-row" style={{ marginTop: 10 }}>
              <input
                type="text"
                value={newPartner}
                maxLength={120}
                placeholder="Tên đối tác mới"
                onChange={(e) => setNewPartner(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newPartner.trim()) {
                    void act(() => adminApi('/api/admin/partners', 'POST', { name: newPartner }), '✓ Đã thêm đối tác.').then((ok) => ok && setNewPartner(''));
                  }
                }}
              />
              <button
                type="button"
                className="btn-mini primary"
                disabled={busy || !newPartner.trim()}
                onClick={() => act(() => adminApi('/api/admin/partners', 'POST', { name: newPartner }), '✓ Đã thêm đối tác.').then((ok) => ok && setNewPartner(''))}
              >
                + Thêm
              </button>
            </div>
          </div>

          <div className="tab-section">
            <h4 className="tab-title" style={{ fontSize: 14 }}>Lựa chọn “Hình thức hợp tác” trong form</h4>
            <p className="admin-hint">Danh sách thả xuống ở form đăng ký hợp tác. Mỗi mô hình ở trên có thể chọn sẵn một hình thức trong danh sách này.</p>
            <ListEditor items={formOptions} onChange={setFormOptions} placeholder="Quảng cáo / banner" max={20} />
            <div className="form-actions">
              <button
                type="button"
                className="admin-btn"
                disabled={busy}
                onClick={() => act(() => adminApi('/api/admin/site-lists', 'PUT', { key: 'partner_form_options', value: formOptions }), '✓ Đã lưu lựa chọn trong form.')}
              >
                Lưu lựa chọn
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
