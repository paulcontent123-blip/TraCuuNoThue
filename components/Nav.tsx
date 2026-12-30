'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import type { DataSources, SiteInfo } from '@/lib/data/site';
import { useUi } from '@/components/UiProvider';
import { BHXH_ENABLED } from '@/lib/config';

type Props = { site: SiteInfo; sources: DataSources; taxPeriod: string; bhxhPeriod: string };

export default function Nav({ site, sources, taxPeriod, bhxhPeriod }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { openApp, openConsult, openAdmin } = useUi();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const cls = (href: string) => (isActive(href) ? 'active' : undefined);

  const goTracuu = (tab: string) => {
    setMenuOpen(false);
    setDropOpen(false);
    router.push('/tra-cuu?tab=' + tab);
  };

  const toggleTheme = () => {
    const root = document.documentElement;
    const cur = root.getAttribute('data-theme');
    const next =
      cur === 'dark'
        ? 'light'
        : cur === 'light'
          ? 'dark'
          : window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'light'
            : 'dark';
    root.setAttribute('data-theme', next);
    try {
      localStorage.setItem('tracuu-theme', next);
    } catch {
      /* chế độ riêng tư: bỏ qua */
    }
  };

  return (
    <nav>
      <div className="nav-inner">
        <Link href="/" className="logo" onClick={() => setMenuOpen(false)} style={{ textDecoration: 'none' }}>
          <div className="logo-mark">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="8" stroke="#fff" strokeWidth="1.5" />
              <path d="M6 10h8M10 6l4 4-4 4" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="logo-text">
            <span className="logo-main">{site.name}</span>
            <span className="logo-sub">{site.sub}</span>
          </div>
        </Link>

        <div className={'nav-links' + (menuOpen ? ' open' : '')} id="navLinks">
          <Link href="/" className={cls('/')} onClick={() => setMenuOpen(false)}>
            Trang chủ
          </Link>

          <div className={'nav-has-dropdown' + (dropOpen ? ' open' : '')}>
            <Link
              href="/tra-cuu"
              className={cls('/tra-cuu')}
              onClick={(e) => {
                // Trên mobile: chạm lần đầu để mở danh sách con
                if (window.innerWidth <= 720 && !dropOpen) {
                  e.preventDefault();
                  setDropOpen(true);
                  return;
                }
                setMenuOpen(false);
                setDropOpen(false);
              }}
            >
              Tra cứu
            </Link>
            <div className="nav-dropdown">
              <div className="nd-item" onClick={() => goTracuu('tax')}>
                <div className="nd-icon" style={{ background: 'rgba(224,48,43,.1)' }}>
                  🏦
                </div>
                <div className="nd-text">
                  <h4>Tra cứu nợ thuế</h4>
                  <p>
                    Dữ liệu {sources.tax} · {taxPeriod}
                  </p>
                </div>
              </div>
              {BHXH_ENABLED ? (
                <div className="nd-item" onClick={() => goTracuu('bhxh')}>
                  <div className="nd-icon" style={{ background: 'rgba(14,158,138,.1)' }}>
                    🛡️
                  </div>
                  <div className="nd-text">
                    <h4>Tra cứu nợ BHXH</h4>
                    <p>
                      Dữ liệu {sources.bhxh} · {bhxhPeriod}
                    </p>
                  </div>
                </div>
              ) : null}
              <div className="nd-item" onClick={() => goTracuu('xuatcanh')}>
                <div className="nd-icon" style={{ background: 'rgba(41,82,227,.1)' }}>
                  ✈️
                </div>
                <div className="nd-text">
                  <h4>Cá nhân cấm xuất cảnh</h4>
                  <p>Danh sách tạm hoãn/cấm xuất cảnh</p>
                </div>
              </div>
            </div>
          </div>

          <Link href="/phap-ly" className={cls('/phap-ly')} onClick={() => setMenuOpen(false)}>
            Pháp lý
          </Link>
          <Link href="/ho-tro" className={cls('/ho-tro')} onClick={() => setMenuOpen(false)}>
            Hỗ trợ
          </Link>
          <Link href="/hop-tac" className={cls('/hop-tac')} onClick={() => setMenuOpen(false)}>
            Hợp tác
          </Link>
        </div>

        <div className="nav-spacer" />

        <div className="nav-ctas">
          <button className="btn-admin" onClick={openAdmin} title="Quản trị">
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="5" r="2.5" stroke="currentColor" strokeWidth="1.5" />
              <path d="M3 13c0-2.761 2.239-4 5-4s5 1.239 5 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <rect x="9.5" y="9.5" width="5" height="5" rx="1.5" fill="var(--a)" opacity=".9" />
              <path d="M11 12l.8.8 1.7-1.7" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Đăng nhập
          </button>
          <button className="btn-app" onClick={openApp}>
            <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <rect x="5" y="2" width="14" height="20" rx="2" />
              <circle cx="12" cy="18" r="1" />
            </svg>
            Tải app theo dõi
          </button>
          <button className="btn-consult" onClick={openConsult}>
            <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            Tư vấn ngay
          </button>
        </div>

        <button className="theme-btn" onClick={toggleTheme} title="Chuyển chủ đề">
          <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="5" />
            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
          </svg>
        </button>

        <button className="menu-btn" onClick={() => setMenuOpen((v) => !v)} aria-label="Menu">
          <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M3 12h18M3 6h18M3 18h18" />
          </svg>
        </button>
      </div>
    </nav>
  );
}
