'use client';

import { useEffect, useState } from 'react';
import { fmtDate } from '@/lib/format';
import type { AdminAccount, AdminRole } from '@/lib/types';

export default function AccountsTab({ currentUserId }: { currentUserId: string }) {
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AdminRole>('editor');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/accounts', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Lỗi tải tài khoản.');
      setAccounts(json.accounts as AdminAccount[]);
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Lỗi tải tài khoản.', kind: 'err' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const create = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, role }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Không tạo được tài khoản.');
      setMessage({ text: '✓ Đã tạo tài khoản ' + username, kind: 'ok' });
      setUsername('');
      setPassword('');
      void load();
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Không tạo được tài khoản.', kind: 'err' });
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (acc: AdminAccount) => {
    const res = await fetch('/api/admin/accounts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: acc.id, is_active: !acc.is_active }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage({ text: json.error || 'Không cập nhật được.', kind: 'err' });
      return;
    }
    void load();
  };

  const remove = async (acc: AdminAccount) => {
    const res = await fetch('/api/admin/accounts?id=' + encodeURIComponent(String(acc.id)), { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) {
      setMessage({ text: json.error || 'Không xoá được.', kind: 'err' });
      return;
    }
    void load();
  };

  return (
    <div>
      <h4 style={{ fontSize: 15, fontWeight: 800, color: 'var(--ink1)', marginBottom: 4 }}>Quản lý tài khoản</h4>
      <p className="admin-hint">Thêm / chỉnh sửa phân quyền biên tập viên và quản trị viên</p>

      {message ? <div className={'form-msg ' + message.kind}>{message.text}</div> : null}

      {loading ? (
        <div className="tc-loading">
          <span className="spinner" />
          Đang tải...
        </div>
      ) : (
        <div className="admin-table-wrap" style={{ marginBottom: 20 }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tên đăng nhập</th>
                <th>Phân quyền</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((acc) => {
                const isSelf = String(acc.id) === currentUserId;
                return (
                  <tr key={acc.id}>
                    <td style={{ fontWeight: 600, color: 'var(--ink1)' }}>
                      {acc.username}
                      {isSelf ? <span style={{ color: 'var(--ink3)', fontWeight: 400 }}> (bạn)</span> : null}
                    </td>
                    <td>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '2px 10px',
                          borderRadius: 20,
                          background: acc.role === 'admin' ? '#fee2e2' : '#dbeafe',
                          color: acc.role === 'admin' ? '#dc2626' : '#1d4ed8',
                        }}
                      >
                        {acc.role === 'admin' ? 'Quản trị viên' : 'Biên tập viên'}
                      </span>
                    </td>
                    <td>{acc.is_active ? '✅ Hoạt động' : '⛔ Đã khoá'}</td>
                    <td>{fmtDate(acc.created_at)}</td>
                    <td>
                      {isSelf ? null : (
                        <div className="admin-row-actions">
                          <button className="btn-mini" onClick={() => toggleActive(acc)}>
                            {acc.is_active ? 'Khoá' : 'Mở'}
                          </button>
                          <button className="btn-mini danger" onClick={() => remove(acc)}>
                            Xoá
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="admin-form" style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
        <h5 style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink2)', marginBottom: 12 }}>➕ Thêm tài khoản mới</h5>
        <div className="form-group">
          <label>Tên đăng nhập</label>
          <input
            type="text"
            placeholder="Ví dụ: editor02"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Mật khẩu</label>
          <input
            type="password"
            placeholder="Tối thiểu 8 ký tự"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Phân quyền</label>
          <select value={role} onChange={(e) => setRole(e.target.value as AdminRole)}>
            <option value="editor">Biên tập viên — Đăng bài, xem leads</option>
            <option value="admin">Quản trị viên — Toàn quyền</option>
          </select>
        </div>
        <button className="admin-btn" onClick={create} disabled={busy}>
          {busy ? 'Đang tạo...' : 'Tạo tài khoản'}
        </button>
      </div>
    </div>
  );
}
