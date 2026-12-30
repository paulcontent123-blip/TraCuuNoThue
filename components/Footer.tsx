'use client';

import Link from 'next/link';
import type { DataSources, SiteInfo } from '@/lib/data/site';
import { useUi } from '@/components/UiProvider';
import { BHXH_ENABLED } from '@/lib/config';

type Props = { site: SiteInfo; sources: DataSources; taxPeriod: string; bhxhPeriod: string };

export default function Footer({ site, sources, taxPeriod, bhxhPeriod }: Props) {
  const { openAdmin } = useUi();

  return (
    <footer>
      <div className="footer-inner">
        <div>
          <div className="footer-logo">{site.name}</div>
          <div className="footer-sub">{site.sub}</div>
          <p className="footer-desc">
            Nền tảng tra cứu dữ liệu nợ thuế và bảo hiểm xã hội chính thức tại TP.HCM, hỗ trợ doanh nghiệp và cá nhân
            kiểm tra tình trạng tuân thủ.
          </p>
        </div>
        <div className="footer-col">
          <h4>Tra cứu</h4>
          <ul>
            <li>
              <Link href="/tra-cuu?tab=tax">Nợ thuế</Link>
            </li>
            {BHXH_ENABLED ? (
              <li>
                <Link href="/tra-cuu?tab=bhxh">Nợ BHXH</Link>
              </li>
            ) : null}
            <li>
              <Link href="/tra-cuu?tab=xuatcanh">Tạm hoãn xuất cảnh</Link>
            </li>
            <li>
              <Link href="/phap-ly">Thông tin pháp lý</Link>
            </li>
          </ul>
        </div>
        <div className="footer-col">
          <h4>Hỗ trợ</h4>
          <ul>
            <li>
              <Link href="/ho-tro#sv1">Tư vấn giải đáp</Link>
            </li>
            <li>
              <Link href="/ho-tro#sv2">Thực thi hồ sơ</Link>
            </li>
            <li>
              <Link href="/ho-tro#sv3">Trường hợp đặc biệt</Link>
            </li>
            <li>
              <Link href="/hop-tac">Hợp tác với chúng tôi</Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <p>
          © {new Date().getFullYear()} {site.domain} · Dữ liệu từ {sources.tax}
          {BHXH_ENABLED ? <> &amp; {sources.bhxh}</> : null}
        </p>
        <p>
          Cập nhật: {taxPeriod} (Thuế) ·{' '}
          {BHXH_ENABLED ? <>{bhxhPeriod} (BHXH) · </> : null}
          <button
            onClick={openAdmin}
            title="Quản trị"
            style={{ color: 'var(--ink3)', opacity: 0.5, fontSize: 11, background: 'none', border: 'none' }}
          >
            ⚙
          </button>
        </p>
      </div>
    </footer>
  );
}
