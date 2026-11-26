import type { Metadata } from 'next';
import Link from 'next/link';
import { accentColor, accentNumberColor, accentSoftBg, getServices } from '@/lib/data/site';

export const metadata: Metadata = {
  title: 'Dịch vụ hỗ trợ',
  description:
    'Giải pháp toàn diện từ tư vấn đến thực thi, xử lý mọi vấn đề liên quan đến nợ thuế, nợ BHXH và xuất cảnh.',
};

export const revalidate = 300;

export default async function HoTroPage() {
  const services = await getServices();

  return (
    <div>
      <div className="page-header">
        <div className="ph-inner">
          <h2>Dịch vụ hỗ trợ</h2>
          <p>Giải pháp toàn diện từ tư vấn đến thực thi, xử lý mọi vấn đề liên quan đến nợ thuế và BHXH</p>
        </div>
      </div>

      <div className="services-page">
        {services.map((s) => {
          const color = accentColor(s.accent);
          const soft = accentSoftBg(s.accent);
          return (
            <div className="service-section" id={s.code} key={s.code}>
              <div
                className="service-hero-card"
                style={
                  soft
                    ? { background: `linear-gradient(135deg,${soft},var(--bg3))`, borderColor: color }
                    : undefined
                }
              >
                <div>
                  <div className="shc-num" style={{ color: accentNumberColor(s.accent) }}>
                    {s.number}
                  </div>
                  <div className="shc-title" style={color ? { color } : undefined}>
                    {s.title}
                  </div>
                  <p className="shc-desc">{s.description}</p>
                </div>
                <div>
                  <span className="shc-badge" style={color ? { background: color } : undefined}>
                    {s.badgeLabel}
                  </span>
                </div>
              </div>

              <div className="service-details">
                {s.detailCards.map((card) => (
                  <div className="sd-card" key={card.heading}>
                    <h4>{card.heading}</h4>
                    <ul>
                      {card.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {s.priceNote ? (
                <div
                  className="price-note"
                  style={soft ? { background: soft, borderColor: color, color } : undefined}
                >
                  {s.priceNote}
                </div>
              ) : null}
            </div>
          );
        })}

        <div
          style={{
            background: 'var(--a-bg)',
            border: '1px solid var(--a)',
            borderRadius: 16,
            padding: 32,
            textAlign: 'center',
          }}
        >
          <h3 style={{ fontSize: 20, fontWeight: 800, color: 'var(--ink1)', marginBottom: 8 }}>
            Không chắc mình cần dịch vụ nào?
          </h3>
          <p style={{ color: 'var(--ink2)', marginBottom: 20 }}>
            Để lại thông tin, chuyên gia của chúng tôi sẽ tư vấn và đề xuất giải pháp phù hợp nhất.
          </p>
          <Link href="/hop-tac" className="btn-primary-lg xl">
            Liên hệ tư vấn miễn phí →
          </Link>
        </div>
      </div>
    </div>
  );
}
