import Link from 'next/link';
import HeroSearch from '@/components/home/HeroSearch';
import HomeLeadForm from '@/components/home/HomeLeadForm';
import NewsSection from '@/components/home/NewsSection';
import { BHXH_ENABLED } from '@/lib/config';
import { getLatestArticles } from '@/lib/data/articles';
import { getHomeStats } from '@/lib/data/lookup';
import {
  getDataSources,
  getNeedOptions,
  getPartners,
  getPartnershipModels,
  getServices,
} from '@/lib/data/site';
import { fmtNumber } from '@/lib/format';
import type { Article } from '@/lib/types';

export const revalidate = 300;

export default async function HomePage() {
  const [sources, partners, services, models, needOptions] = await Promise.all([
    getDataSources(),
    getPartners(),
    getServices(),
    getPartnershipModels(),
    getNeedOptions(),
  ]);

  let stats = {
    taxCount: 0,
    bhxhCount: 0,
    taxPeriod: sources.taxPeriodFallback,
    bhxhPeriod: sources.bhxhPeriodFallback,
  };
  let articles: Article[] = [];
  // Tách riêng để một truy vấn hỏng không kéo theo phần còn lại:
  // bài viết lỗi thì vẫn hiện đúng số liệu thống kê và ngược lại.
  const [statsResult, articlesResult] = await Promise.allSettled([
    getHomeStats(),
    getLatestArticles(4),
  ]);
  if (statsResult.status === 'fulfilled') stats = statsResult.value;
  if (articlesResult.status === 'fulfilled') articles = articlesResult.value;

  return (
    <div>
      {/* HERO */}
      <div className="hero">
        <p className="section-label" style={{ color: 'rgba(255,255,255,.7)', marginBottom: 10 }}>
          Dữ liệu chính thức · Cập nhật {stats.taxPeriod}
        </p>
        <h1>
          Tra cứu nợ thuế &amp;
          <br />
          bảo hiểm xã hội
        </h1>
        <p>
          Dữ liệu từ {sources.tax}. Nhập số CCCD hoặc mã số thuế để kiểm tra tình trạng nợ.
        </p>
        <HeroSearch />
      </div>

      {/* STATS + TRA CỨU CHUYÊN SÂU */}
      <div className="section">
        <div className="section-inner">
          <div className="stats-strip">
            <div className="stat-item">
              <div className="stat-num">{fmtNumber(stats.taxCount)}</div>
              <div className="stat-lbl">Doanh nghiệp nợ thuế</div>
            </div>
            {BHXH_ENABLED && stats.bhxhCount > 0 ? (
              <div className="stat-item">
                <div className="stat-num">{fmtNumber(stats.bhxhCount)}</div>
                <div className="stat-lbl">Doanh nghiệp nợ BHXH</div>
              </div>
            ) : null}
            <div className="stat-item">
              <div className="stat-num">{stats.taxPeriod}</div>
              <div className="stat-lbl">Dữ liệu thuế mới nhất</div>
            </div>
            {BHXH_ENABLED && stats.bhxhCount > 0 ? (
              <div className="stat-item">
                <div className="stat-num">{stats.bhxhPeriod}</div>
                <div className="stat-lbl">Dữ liệu BHXH mới nhất</div>
              </div>
            ) : null}
          </div>

          <div className="section-head">
            <div className="section-label">Chuyên sâu</div>
            <h2 className="section-title">Tra cứu chuyên sâu</h2>
            <p className="section-desc">
              Các mảng tra cứu nghiệp vụ được xây dựng độc lập, dành cho doanh nghiệp, kế toán và pháp lý.
            </p>
          </div>
          <div className="cards-3">
            <Link href="/tra-cuu?tab=tax" className="card">
              <div className="card-icon">🏦</div>
              <h3>Tra cứu nợ thuế</h3>
              <p>Kiểm tra tình trạng nợ thuế của doanh nghiệp tại {sources.tax} theo kỳ công bố mới nhất.</p>
              <div className="card-arrow">
                Tra cứu ngay <span>→</span>
              </div>
            </Link>
            {BHXH_ENABLED ? (
              <Link href="/tra-cuu?tab=bhxh" className="card">
                <div className="card-icon">🛡️</div>
                <h3>Tra cứu nợ BHXH</h3>
                <p>
                  Tra cứu danh sách doanh nghiệp nợ bảo hiểm xã hội, ảnh hưởng trực tiếp đến quyền lợi người lao động.
                </p>
                <div className="card-arrow">
                  Tra cứu ngay <span>→</span>
                </div>
              </Link>
            ) : null}
            <Link href="/phap-ly" className="card">
              <div className="card-icon">✈️</div>
              <h3>Tạm hoãn &amp; cấm xuất cảnh</h3>
              <p>
                Cập nhật quy định, căn cứ pháp lý và danh sách đối tượng bị tạm hoãn, cấm xuất cảnh liên quan đến nợ
                thuế.
              </p>
              <div className="card-arrow">
                Xem chi tiết <span>→</span>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* TIN TỨC PHÁP LÝ */}
      {articles.length ? (
        <div
          className="section"
          style={{
            background: 'var(--bg2)',
            borderTop: '1px solid var(--border)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div className="section-inner">
            <div className="section-head">
              <div className="section-label">Cập nhật</div>
              <h2 className="section-title">Thông tin pháp lý mới nhất</h2>
              <p className="section-desc">
                Các văn bản, thông tư và quy định về thuế, BHXH và xuất cảnh được cập nhật thường xuyên.
              </p>
            </div>
            <NewsSection articles={articles} />
          </div>
        </div>
      ) : null}

      {/* HỖ TRỢ GIẢI QUYẾT */}
      {services.length ? (
        <div className="section">
          <div className="section-inner">
            <div className="section-head">
              <div className="section-label">Dịch vụ</div>
              <h2 className="section-title">Hỗ trợ giải quyết</h2>
              <p className="section-desc">
                Các nhóm dịch vụ hỗ trợ toàn diện từ tư vấn đến thực thi, phù hợp với từng nhu cầu cụ thể.
              </p>
            </div>
            <div className="support-grid">
              {services.map((s) => (
                <div className={'support-card accent-' + s.accent} key={s.code}>
                  <div className="sc-num">{s.number}</div>
                  <h3>{s.homeTitle}</h3>
                  <p>{s.summary}</p>
                  <ul>
                    {s.homeBullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div style={{ textAlign: 'center', marginTop: 28 }}>
              <Link href="/ho-tro" className="btn-primary-lg">
                Tìm hiểu chi tiết dịch vụ →
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {/* ĐỐI TÁC */}
      {partners.length ? (
        <div className="marquee-wrap">
          <div className="marquee-track">
            {[...partners, ...partners].map((p, i) => (
              <div className="partner-logo" key={p + i}>
                {p}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* MÔ HÌNH HỢP TÁC */}
      {models.length ? (
        <div className="section" style={{ background: 'var(--bg2)', borderTop: '1px solid var(--border)' }}>
          <div className="section-inner">
            <div className="section-head">
              <div className="section-label">Hợp tác</div>
              <h2 className="section-title">Mô hình hợp tác đa dạng</h2>
              <p className="section-desc">
                Chúng tôi mở cửa cho nhiều hình thức hợp tác chiến lược — từ dịch vụ nghề nghiệp đến quảng cáo và phân
                phối tài chính.
              </p>
            </div>
            <div className="cards-4">
              {models.map((m) => (
                <Link href={'/hop-tac#' + m.code} className="card" key={m.code}>
                  <div className="card-icon">{m.icon}</div>
                  <h3>{m.title}</h3>
                  <p>{m.homeDesc}</p>
                  <div className="card-arrow">
                    Tìm hiểu <span>→</span>
                  </div>
                </Link>
              ))}
            </div>
            <div style={{ textAlign: 'center', marginTop: 28 }}>
              <Link href="/hop-tac" className="btn-primary-lg">
                Xem chi tiết các hình thức hợp tác →
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {/* FORM HỢP TÁC */}
      <div className="section">
        <div className="section-inner">
          <div className="hopdong-banner">
            <div className="hb-left">
              <h2>Hợp tác cùng chúng tôi</h2>
              <p>
                Chúng tôi hỗ trợ doanh nghiệp giải quyết nợ thuế và BHXH một cách chuyên nghiệp, nhanh chóng. Hãy để lại
                thông tin để nhận tư vấn miễn phí.
              </p>
              <div className="hb-badges">
                <span className="hb-badge">✓ Phản hồi trong 24h</span>
                <span className="hb-badge">✓ Tư vấn miễn phí</span>
                <span className="hb-badge">✓ Bảo mật thông tin</span>
              </div>
            </div>
            <HomeLeadForm needOptions={needOptions} />
          </div>
        </div>
      </div>
    </div>
  );
}
