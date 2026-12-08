'use client';

import { useCallback, useEffect, useState } from 'react';
import LeadsTab from '@/components/admin/LeadsTab';
import ContentTab from '@/components/admin/ContentTab';
import ImportTab from '@/components/admin/ImportTab';
import AccountsTab from '@/components/admin/AccountsTab';
import SupportTab from '@/components/admin/SupportTab';
import PartnershipTab from '@/components/admin/PartnershipTab';
import SourcesTab from '@/components/admin/SourcesTab';
import type { SessionUser } from '@/lib/types';

type Tab = 'leads' | 'content' | 'support' | 'partner' | 'upload' | 'sources' | 'users';

export default function AdminPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [supabaseWrite, setSupabaseWrite] = useState(true);
  const [tab, setTab] = useState<Tab>('leads');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/me', { cache: 'no-store' });
      const json = await res.json();
      setUser(json.user ?? null);
      setSupabaseWrite(Boolean(json.supabase?.write));
    } catch {
      setUser(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (open) void loadSession();
  }, [open, loadSession]);

  const login = async () => {
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Đăng nhập thất bại.');
      setUser(json.user as SessionUser);
      setPassword('');
      setTab('leads');
    } catch (e) {
      setLoginError(e instanceof Error ? e.message : 'Đăng nhập thất bại.');
      setPassword('');
    } finally {
      setLoggingIn(false);
    }
  };

  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setUser(null);
    setUsername('');
    setPassword('');
  };

  const isAdmin = user?.role === 'admin';

  return (
    <div
      className={'admin-overlay' + (open ? ' open' : '')}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={'admin-panel' + (user ? ' is-wide' : '')}>
        <div className="admin-header">
          <div>
            <h2>🔐 Quản trị nội dung</h2>
            {user ? (
              <span
                style={{
                  display: 'inline-block',
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 10px',
                  borderRadius: 20,
                  marginTop: 4,
                  background: isAdmin ? '#fee2e2' : '#dbeafe',
                  color: isAdmin ? '#dc2626' : '#1d4ed8',
                }}
              >
                {user.label} · {user.username}
              </span>
            ) : null}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {user ? (
              <button
                onClick={logout}
                style={{
                  background: 'none',
                  border: '1px solid var(--border)',
                  padding: '4px 12px',
                  borderRadius: 8,
                  fontSize: 12,
                  color: 'var(--ink3)',
                }}
              >
                Đăng xuất
              </button>
            ) : null}
            <button className="admin-close" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        {user ? (
          <div className="admin-tabs">
            <div className={'admin-tab' + (tab === 'leads' ? ' active' : '')} onClick={() => setTab('leads')}>
              📋 Leads
            </div>
            <div className={'admin-tab' + (tab === 'content' ? ' active' : '')} onClick={() => setTab('content')}>
              📝 Đăng bài
            </div>
            {isAdmin ? (
              <>
                <div className={'admin-tab' + (tab === 'support' ? ' active' : '')} onClick={() => setTab('support')}>
                  🛠️ Hỗ trợ
                </div>
                <div className={'admin-tab' + (tab === 'partner' ? ' active' : '')} onClick={() => setTab('partner')}>
                  🤝 Hợp tác
                </div>
                <div className={'admin-tab' + (tab === 'upload' ? ' active' : '')} onClick={() => setTab('upload')}>
                  📂 Nhập Excel/CSV
                </div>
                <div className={'admin-tab' + (tab === 'sources' ? ' active' : '')} onClick={() => setTab('sources')}>
                  🔄 Lấy dữ liệu
                </div>
                <div className={'admin-tab' + (tab === 'users' ? ' active' : '')} onClick={() => setTab('users')}>
                  👥 Tài khoản
                </div>
              </>
            ) : null}
          </div>
        ) : null}

        <div className="admin-body">
          {checking ? (
            <div className="tc-loading">
              <span className="spinner" />
              Đang kiểm tra phiên đăng nhập...
            </div>
          ) : !user ? (
            <div className="admin-section active">
              <div className="admin-login-wrap admin-form">
                <div style={{ textAlign: 'center', marginBottom: 24 }}>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      background: 'var(--a)',
                      borderRadius: 14,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 12px',
                      fontSize: 26,
                    }}
                  >
                    🔐
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--ink1)' }}>Đăng nhập quản trị</h3>
                  <p style={{ fontSize: 13, color: 'var(--ink3)', marginTop: 4 }}>
                    Dành cho biên tập viên &amp; quản trị viên
                  </p>
                </div>
                <div className="form-group">
                  <label>Tên đăng nhập</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: editor01"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void login();
                    }}
                  />
                </div>
                <div className="form-group">
                  <label>Mật khẩu</label>
                  <input
                    type="password"
                    placeholder="Nhập mật khẩu..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void login();
                    }}
                  />
                </div>
                {loginError ? <p style={{ color: 'var(--red)', fontSize: 13, marginBottom: 12 }}>❌ {loginError}</p> : null}
                <button className="admin-btn" onClick={login} disabled={loggingIn}>
                  {loggingIn ? 'Đang đăng nhập...' : 'Đăng nhập →'}
                </button>
                <p style={{ fontSize: 11, color: 'var(--ink3)', textAlign: 'center', marginTop: 12 }}>
                  Liên hệ quản trị viên nếu quên mật khẩu
                </p>
              </div>
            </div>
          ) : (
            <>
              {!supabaseWrite ? (
                <div className="form-msg err">
                  Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY — đang ở chế độ demo, các thao tác ghi dữ liệu sẽ không lưu
                  được.
                </div>
              ) : null}
              <div className={'admin-section' + (tab === 'leads' ? ' active' : '')}>
                {tab === 'leads' ? <LeadsTab /> : null}
              </div>
              <div className={'admin-section' + (tab === 'content' ? ' active' : '')}>
                {tab === 'content' ? <ContentTab role={user.role} /> : null}
              </div>
              {isAdmin ? (
                <>
                  <div className={'admin-section' + (tab === 'support' ? ' active' : '')}>
                    {tab === 'support' ? <SupportTab /> : null}
                  </div>
                  <div className={'admin-section' + (tab === 'partner' ? ' active' : '')}>
                    {tab === 'partner' ? <PartnershipTab /> : null}
                  </div>
                  <div className={'admin-section' + (tab === 'upload' ? ' active' : '')}>
                    {tab === 'upload' ? <ImportTab /> : null}
                  </div>
                  {/* Luôn gắn sẵn để chuyển tab không làm mất dữ liệu đã lấy */}
                  <div className={'admin-section' + (tab === 'sources' ? ' active' : '')}>
                    <SourcesTab />
                  </div>
                  <div className={'admin-section' + (tab === 'users' ? ' active' : '')}>
                    {tab === 'users' ? <AccountsTab currentUserId={user.id} /> : null}
                  </div>
                </>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
