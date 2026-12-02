'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AccentDot,
  AccentPicker,
  CardsEditor,
  ListEditor,
  adminApi,
  type Notice,
} from '@/components/admin/editors';
import type { Accent, AdminService, DetailCard } from '@/lib/types';

type Draft = {
  id?: number;
  title: string;
  home_title: string;
  summary: string;
  description: string;
  badge_label: string;
  accent: Accent;
  home_bullets: string[];
  detail_cards: DetailCard[];
  price_note: string;
};

const EMPTY: Draft = {
  title: '',
  home_title: '',
  summary: '',
  description: '',
  badge_label: '',
  accent: 'blue',
  home_bullets: [''],
  detail_cards: [{ heading: '', items: [''] }],
  price_note: 'ℹ️ Phí dịch vụ: Vui lòng điền thông tin để nhận báo phí phù hợp với từng trường hợp cụ thể.',
};

function toDraft(s: AdminService): Draft {
  return {
    id: s.id,
    title: s.title,
    home_title: s.home_title,
    summary: s.summary,
    description: s.description,
    badge_label: s.badge_label,
    accent: s.accent,
    home_bullets: s.home_bullets.length ? s.home_bullets : [''],
    detail_cards: s.detail_cards.length ? s.detail_cards : [{ heading: '', items: [''] }],
    price_note: s.price_note,
  };
}

export default function SupportTab() {
  const [services, setServices] = useState<AdminService[]>([]);
  const [needOptions, setNeedOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const load = useCallback(async () => {
    try {
      const [s, lists] = await Promise.all([
        adminApi<{ services: AdminService[] }>('/api/admin/services'),
        adminApi<{ need_options: string[] }>('/api/admin/site-lists'),
      ]);
      setServices(s.services);
      setNeedOptions(lists.need_options);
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
          ? adminApi('/api/admin/services', 'PUT', draft)
          : adminApi('/api/admin/services', 'POST', draft),
      draft.id ? '✓ Đã lưu dịch vụ. Trang web đã cập nhật.' : '✓ Đã thêm dịch vụ mới. Trang web đã cập nhật.',
    );
    if (ok) setDraft(null);
  };

  const remove = (s: AdminService) => {
    if (!window.confirm(`Xoá dịch vụ "${s.title}"? Thao tác này không hoàn tác được.`)) return;
    void act(() => adminApi('/api/admin/services?id=' + s.id, 'DELETE'), '✓ Đã xoá dịch vụ.');
  };

  const patch = (next: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...next } : d));

  // ───────────── màn hình sửa một dịch vụ ─────────────
  if (draft) {
    return (
      <div>
        <h4 className="tab-title">{draft.id ? 'Sửa dịch vụ' : 'Thêm dịch vụ mới'}</h4>
        <p className="admin-hint">
          Nội dung hiện ở trang <b>Hỗ trợ</b> và khối <b>“Hỗ trợ giải quyết”</b> ở trang chủ.
        </p>
        {notice ? <div className={'form-msg ' + notice.kind}>{notice.text}</div> : null}

        <div className="admin-form wide">
          <div className="form-group">
            <label>Tiêu đề (trang Hỗ trợ) *</label>
            <input type="text" value={draft.title} onChange={(e) => patch({ title: e.target.value })} placeholder="Tư vấn & giải đáp chung" />
          </div>
          <div className="form-group">
            <label>Tiêu đề ngắn (trang chủ)</label>
            <input
              type="text"
              value={draft.home_title}
              onChange={(e) => patch({ home_title: e.target.value })}
              placeholder="Để trống sẽ dùng tiêu đề đầy đủ"
            />
          </div>
          <div className="form-group">
            <label>Mô tả ngắn (trang chủ)</label>
            <textarea rows={2} value={draft.summary} onChange={(e) => patch({ summary: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Mô tả đầy đủ (thẻ lớn ở trang Hỗ trợ)</label>
            <textarea rows={3} value={draft.description} onChange={(e) => patch({ description: e.target.value })} />
          </div>
          <div className="form-row-2">
            <div className="form-group">
              <label>Nhãn nút trong thẻ lớn</label>
              <input type="text" value={draft.badge_label} onChange={(e) => patch({ badge_label: e.target.value })} placeholder="Đặt lịch tư vấn" />
            </div>
            <div className="form-group">
              <label>Màu nhấn</label>
              <AccentPicker value={draft.accent} onChange={(accent) => patch({ accent })} />
            </div>
          </div>
          <div className="form-group">
            <label>Các gạch đầu dòng ở trang chủ</label>
            <ListEditor
              items={draft.home_bullets}
              onChange={(home_bullets) => patch({ home_bullets })}
              placeholder="Giải đáp thắc mắc về nợ thuế, BHXH"
              max={12}
            />
          </div>
          <div className="form-group">
            <label>Các thẻ chi tiết ở trang Hỗ trợ</label>
            <CardsEditor cards={draft.detail_cards} onChange={(detail_cards) => patch({ detail_cards })} />
          </div>
          <div className="form-group">
            <label>Ghi chú phí dịch vụ (để trống nếu không hiển thị)</label>
            <textarea rows={2} value={draft.price_note} onChange={(e) => patch({ price_note: e.target.value })} />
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
          <h4 className="tab-title">Quản lý Hỗ trợ</h4>
          <p className="admin-hint" style={{ margin: 0 }}>
            Các nhóm dịch vụ hiện ở trang Hỗ trợ và trang chủ. Lưu xong trang web cập nhật ngay.
          </p>
        </div>
        <div className="tab-head-actions">
          <a className="btn-mini" href="/ho-tro" target="_blank" rel="noreferrer">
            Xem trang ↗
          </a>
          <button type="button" className="btn-mini primary" onClick={() => { setNotice(null); setDraft({ ...EMPTY }); }}>
            + Thêm dịch vụ
          </button>
        </div>
      </div>

      {notice ? <div className={'form-msg ' + notice.kind}>{notice.text}</div> : null}

      {loading ? (
        <div className="tc-loading">
          <span className="spinner" />
          Đang tải...
        </div>
      ) : !services.length ? (
        <div className="empty-state">
          <div className="es-icon">🛠️</div>
          <p>Chưa có dịch vụ nào. Bấm “Thêm dịch vụ” để tạo.</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: 44 }}>#</th>
                <th>Dịch vụ</th>
                <th style={{ width: 110 }}>Trạng thái</th>
                <th style={{ width: 250 }}></th>
              </tr>
            </thead>
            <tbody>
              {services.map((s, i) => (
                <tr key={s.id} className={s.is_active ? '' : 'row-off'}>
                  <td style={{ fontWeight: 700 }}>{String(i + 1).padStart(2, '0')}</td>
                  <td>
                    <div className="row-title">
                      <AccentDot accent={s.accent} /> {s.title}
                    </div>
                    <div className="row-sub">{s.summary}</div>
                  </td>
                  <td>{s.is_active ? '✅ Đang hiện' : '🚫 Đang ẩn'}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button type="button" className="btn-mini" disabled={busy || i === 0} title="Lên" onClick={() => act(() => adminApi('/api/admin/services', 'PATCH', { id: s.id, move: 'up' }), '✓ Đã đổi thứ tự.')}>
                        ↑
                      </button>
                      <button type="button" className="btn-mini" disabled={busy || i === services.length - 1} title="Xuống" onClick={() => act(() => adminApi('/api/admin/services', 'PATCH', { id: s.id, move: 'down' }), '✓ Đã đổi thứ tự.')}>
                        ↓
                      </button>
                      <button type="button" className="btn-mini" disabled={busy} onClick={() => { setNotice(null); setDraft(toDraft(s)); }}>
                        Sửa
                      </button>
                      <button
                        type="button"
                        className="btn-mini"
                        disabled={busy}
                        onClick={() => act(() => adminApi('/api/admin/services', 'PATCH', { id: s.id, is_active: !s.is_active }), s.is_active ? '✓ Đã ẩn dịch vụ.' : '✓ Đã hiện dịch vụ.')}
                      >
                        {s.is_active ? 'Ẩn' : 'Hiện'}
                      </button>
                      <button type="button" className="btn-mini danger" disabled={busy} onClick={() => remove(s)}>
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
        <h4 className="tab-title" style={{ fontSize: 14 }}>Lựa chọn “Nhu cầu hỗ trợ” trong form trang chủ</h4>
        <p className="admin-hint">Danh sách thả xuống người dùng chọn khi gửi yêu cầu tư vấn.</p>
        <ListEditor items={needOptions} onChange={setNeedOptions} placeholder="Tư vấn nợ thuế" max={20} />
        <div className="form-actions">
          <button
            type="button"
            className="admin-btn"
            disabled={busy}
            onClick={() => act(() => adminApi('/api/admin/site-lists', 'PUT', { key: 'need_options', value: needOptions }), '✓ Đã lưu lựa chọn trong form.')}
          >
            Lưu lựa chọn
          </button>
        </div>
      </div>
    </div>
  );
}
