'use client';

import { useRef, useState } from 'react';
import type { Accent, PartnershipModel } from '@/lib/data/site';

type Props = { models: PartnershipModel[]; formOptions: string[] };

function colorVar(accent: Accent): string | undefined {
  if (accent === 'teal') return 'var(--teal)';
  if (accent === 'amber') return 'var(--amber)';
  return undefined;
}

function iconBg(accent: Accent): string | undefined {
  if (accent === 'teal') return 'rgba(14,158,138,.1)';
  if (accent === 'amber') return 'rgba(224,123,14,.1)';
  return undefined;
}

function tagStyle(accent: Accent): React.CSSProperties | undefined {
  if (accent === 'teal') return { background: 'rgba(14,158,138,.1)', color: 'var(--teal)' };
  if (accent === 'amber') return { background: 'rgba(224,123,14,.1)', color: 'var(--amber)' };
  return undefined;
}

export default function HopTacClient({ models, formOptions }: Props) {
  // Chưa có mô hình hợp tác nào thì mở sẵn form, vì không còn nút nào để mở
  const [formOpen, setFormOpen] = useState(models.length === 0);
  const [type, setType] = useState('');
  const [org, setOrg] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');
  const formRef = useRef<HTMLDivElement | null>(null);

  const openForm = (value: string) => {
    setType(value);
    setFormOpen(true);
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const submit = async () => {
    if (!phone.trim() || !type) {
      setError('Vui lòng điền số điện thoại và chọn hình thức hợp tác.');
      return;
    }
    setState('sending');
    setError('');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'partner',
          name: org.trim() || 'Đối tác (chưa cung cấp tên)',
          phone: phone.trim(),
          email: email.trim() || null,
          company: org.trim() || null,
          need: type,
          message: message.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gửi đề xuất thất bại.');
      setState('done');
    } catch (e) {
      setState('idle');
      setError(e instanceof Error ? e.message : 'Gửi đề xuất thất bại.');
    }
  };

  return (
    <div className="hopdong-page">
      <div className="hop-sections">
        {models.map((s) => (
          <div className="hop-section" id={s.code} key={s.code} style={{ borderColor: colorVar(s.accent) }}>
            <div className="hop-sec-head">
              <div className="hop-sec-icon" style={{ background: iconBg(s.accent) }}>
                {s.icon}
              </div>
              <div>
                <div className="section-label" style={{ color: colorVar(s.accent) }}>
                  {s.label}
                </div>
                <h3>{s.title}</h3>
                <p>{s.description}</p>
              </div>
            </div>
            <div className="hop-sec-body">
              <div className="hop-benefit-grid">
                {s.benefits.map((b) => (
                  <div className="hop-benefit" key={b.title}>
                    <div className="hb-icon">{b.icon}</div>
                    <h4>{b.title}</h4>
                    <p>{b.desc}</p>
                  </div>
                ))}
              </div>
              <div className="hop-cta-row">
                <span className="hop-tag" style={tagStyle(s.accent)}>
                  {s.fitNote}
                </span>
                <button
                  className="hop-btn"
                  style={{ background: colorVar(s.accent) }}
                  onClick={() => openForm(s.formValue)}
                >
                  {s.ctaLabel}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div ref={formRef} style={{ marginTop: 40, display: formOpen ? 'block' : 'none' }}>
        <div className="hopdong-grid">
          <div className="hd-why">
            <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--ink1)', marginBottom: 12 }}>
              📬 Gửi thông tin hợp tác
            </h3>
            <div className="hd-why-item">
              <div className="hd-why-icon">⚡</div>
              <div>
                <h4>Phản hồi trong 24h</h4>
                <p>Tiếp nhận và phân loại nhu cầu nhanh chóng</p>
              </div>
            </div>
            <div className="hd-why-item">
              <div className="hd-why-icon">🔒</div>
              <div>
                <h4>Bảo mật tuyệt đối</h4>
                <p>Thông tin đối tác được bảo mật theo chuẩn NDA</p>
              </div>
            </div>
            <div className="hd-why-item">
              <div className="hd-why-icon">🤝</div>
              <div>
                <h4>Hợp đồng minh bạch</h4>
                <p>Điều khoản rõ ràng, không phí ẩn, không ràng buộc dài hạn</p>
              </div>
            </div>
          </div>
          <div className="hd-form-card">
            <h3>Đăng ký hợp tác</h3>
            <p className="sub">Điền thông tin để nhận tư vấn về hình thức hợp tác phù hợp</p>
            {state === 'done' ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
                <h4 style={{ fontSize: 17, fontWeight: 800, color: 'var(--ink1)', marginBottom: 8 }}>
                  Đã nhận đề xuất hợp tác!
                </h4>
                <p style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.6 }}>
                  Chúng tôi sẽ liên hệ <strong>{phone}</strong> trong vòng <strong>24 giờ làm việc</strong>.
                </p>
              </div>
            ) : (
              <>
                {error ? <div className="form-msg err">{error}</div> : null}
                <div className="form-group">
                  <label>Tên tổ chức / cá nhân</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Công ty Luật ABC"
                    value={org}
                    onChange={(e) => setOrg(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Số điện thoại *</label>
                  <input type="tel" placeholder="0901 234 567" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    placeholder="email@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Hình thức hợp tác quan tâm *</label>
                  <select value={type} onChange={(e) => setType(e.target.value)}>
                    <option value="">-- Chọn hình thức --</option>
                    {formOptions.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Mô tả đề xuất hợp tác</label>
                  <textarea
                    placeholder="Mô tả ngắn về tổ chức và hình thức hợp tác mong muốn..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>
                <button className="form-btn" onClick={submit} disabled={state === 'sending'}>
                  {state === 'sending' ? 'Đang gửi...' : 'Gửi đề xuất hợp tác'}
                </button>
                <p className="form-note">
                  🔒 Thông tin của bạn được bảo mật tuyệt đối. Chúng tôi sẽ liên hệ trong vòng 24 giờ làm việc.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
