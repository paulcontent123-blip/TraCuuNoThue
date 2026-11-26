'use client';

import { useState } from 'react';
import type { AppInfo } from '@/lib/data/site';

export default function AppModal({
  open,
  onClose,
  info,
}: {
  open: boolean;
  onClose: () => void;
  info: AppInfo;
}) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const subscribe = async () => {
    if (sending) return;
    setError('');
    if (!/^[^s@]+@[^s@]+.[^s@]{2,}$/.test(email.trim())) {
      setError('Email không hợp lệ.');
      return;
    }
    setSending(true);
    try {
      const res = await fetch('/api/app-subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Không lưu được email.');
      setEmail('');
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không lưu được email.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className={'overlay' + (open ? ' open' : '')}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal" style={{ maxWidth: 400 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--ink1)' }}>📱 Tải app tracuu</h3>
          <button className="modal-close" style={{ position: 'static' }} onClick={onClose}>
            ✕
          </button>
        </div>
        <p style={{ fontSize: 14, color: 'var(--ink2)', marginBottom: 24, lineHeight: 1.6 }}>
          {info.intro}
        </p>
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <div
            style={{
              background: '#fff',
              borderRadius: 14,
              padding: 12,
              border: '1px solid var(--border)',
              flexShrink: 0,
            }}
          >
            <svg width="140" height="140" viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
              <rect x="10" y="10" width="40" height="40" rx="4" fill="#1a1a2e" />
              <rect x="18" y="18" width="24" height="24" rx="2" fill="#fff" />
              <rect x="24" y="24" width="12" height="12" rx="1" fill="#2952e3" />
              <rect x="90" y="10" width="40" height="40" rx="4" fill="#1a1a2e" />
              <rect x="98" y="18" width="24" height="24" rx="2" fill="#fff" />
              <rect x="104" y="24" width="12" height="12" rx="1" fill="#2952e3" />
              <rect x="10" y="90" width="40" height="40" rx="4" fill="#1a1a2e" />
              <rect x="18" y="98" width="24" height="24" rx="2" fill="#fff" />
              <rect x="24" y="104" width="12" height="12" rx="1" fill="#2952e3" />
              <g fill="#1a1a2e">
                <rect x="60" y="10" width="7" height="7" rx="1" />
                <rect x="70" y="10" width="7" height="7" rx="1" />
                <rect x="60" y="20" width="7" height="7" rx="1" />
                <rect x="80" y="20" width="7" height="7" rx="1" />
                <rect x="70" y="30" width="7" height="7" rx="1" />
                <rect x="80" y="30" width="7" height="7" rx="1" />
                <rect x="60" y="40" width="7" height="7" rx="1" />
                <rect x="80" y="40" width="7" height="7" rx="1" />
                <rect x="10" y="60" width="7" height="7" rx="1" />
                <rect x="20" y="60" width="7" height="7" rx="1" />
                <rect x="40" y="60" width="7" height="7" rx="1" />
                <rect x="60" y="60" width="7" height="7" rx="1" />
                <rect x="80" y="60" width="7" height="7" rx="1" />
                <rect x="100" y="60" width="7" height="7" rx="1" />
                <rect x="120" y="60" width="7" height="7" rx="1" />
                <rect x="10" y="70" width="7" height="7" rx="1" />
                <rect x="30" y="70" width="7" height="7" rx="1" />
                <rect x="50" y="70" width="7" height="7" rx="1" />
                <rect x="70" y="70" width="7" height="7" rx="1" />
                <rect x="90" y="70" width="7" height="7" rx="1" />
                <rect x="110" y="70" width="7" height="7" rx="1" />
                <rect x="20" y="80" width="7" height="7" rx="1" />
                <rect x="40" y="80" width="7" height="7" rx="1" />
                <rect x="60" y="80" width="7" height="7" rx="1" />
                <rect x="80" y="80" width="7" height="7" rx="1" />
                <rect x="120" y="80" width="7" height="7" rx="1" />
                <rect x="60" y="90" width="7" height="7" rx="1" />
                <rect x="80" y="90" width="7" height="7" rx="1" />
                <rect x="100" y="90" width="7" height="7" rx="1" />
                <rect x="60" y="100" width="7" height="7" rx="1" />
                <rect x="70" y="100" width="7" height="7" rx="1" />
                <rect x="110" y="100" width="7" height="7" rx="1" />
                <rect x="120" y="100" width="7" height="7" rx="1" />
                <rect x="60" y="110" width="7" height="7" rx="1" />
                <rect x="80" y="110" width="7" height="7" rx="1" />
                <rect x="100" y="110" width="7" height="7" rx="1" />
                <rect x="60" y="120" width="7" height="7" rx="1" />
                <rect x="90" y="120" width="7" height="7" rx="1" />
                <rect x="110" y="120" width="7" height="7" rx="1" />
              </g>
              <rect x="58" y="58" width="24" height="24" rx="5" fill="var(--a)" />
              <text x="70" y="75" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#fff" fontFamily="sans-serif">
                tc
              </text>
            </svg>
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 13, color: 'var(--ink3)', marginBottom: 12 }}>Hoặc tải theo nền tảng:</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <a
                href={info.ios_url || undefined}
                className="store-link"
                target={info.ios_url ? '_blank' : undefined}
                rel="noopener noreferrer"
                style={info.ios_url ? undefined : { opacity: 0.55, cursor: 'default' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
                </svg>
                <span style={{ fontSize: 13, fontWeight: 600 }}>App Store (iOS)</span>
              </a>
              <a
                href={info.android_url || undefined}
                className="store-link"
                target={info.android_url ? '_blank' : undefined}
                rel="noopener noreferrer"
                style={info.android_url ? undefined : { opacity: 0.55, cursor: 'default' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M3.18 23.76c.3.17.64.22.98.14l12.43-7.17-2.64-2.64-10.77 9.67zm-1.12-19.7C1.75 4.4 1.5 4.83 1.5 5.44v13.12c0 .61.25 1.04.56 1.38l.07.07 7.35-7.35v-.17L2.06 4.06zm17.62 8.27l-2.49-1.44-2.95 2.95 2.95 2.95 2.5-1.44c.71-.41.71-1.61-.01-2.02zM4.16.76c-.34-.08-.68-.03-.98.14l10.64 9.55 2.64-2.64L4.16.76z" />
                </svg>
                <span style={{ fontSize: 13, fontWeight: 600 }}>Google Play (Android)</span>
              </a>
            </div>
            <p style={{ fontSize: 11, color: 'var(--ink3)', marginTop: 10, lineHeight: 1.5 }}>
              {info.launch_note}
              <br />
              Để nhận thông báo sớm:
            </p>
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <input
                type="email"
                placeholder="Email của bạn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  flex: 1,
                  background: 'var(--bg3)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '7px 10px',
                  fontSize: 12,
                  color: 'var(--ink1)',
                  fontFamily: 'inherit',
                  outline: 'none',
                }}
              />
              <button
                onClick={subscribe}
                disabled={sending}
                style={{
                  background: 'var(--a)',
                  color: '#fff',
                  borderRadius: 8,
                  padding: '7px 12px',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {sent ? '✓' : sending ? '...' : 'Đăng ký'}
              </button>
            </div>
            {sent ? (
              <p style={{ fontSize: 11, color: 'var(--green)', marginTop: 6 }}>
                Đã lưu email, chúng tôi sẽ báo bạn khi app ra mắt.
              </p>
            ) : null}
            {error ? (
              <p style={{ fontSize: 11, color: 'var(--red)', marginTop: 6 }}>{error}</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
