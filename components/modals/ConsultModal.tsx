'use client';

import { useEffect, useState } from 'react';
import type { ConsultNote } from '@/lib/data/site';

export default function ConsultModal({
  open,
  onClose,
  note,
}: {
  open: boolean;
  onClose: () => void;
  note: ConsultNote;
}) {
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setDone(false);
      setError('');
      setPhone('');
      setCompany('');
      setContent('');
    }
  }, [open]);

  const submit = async () => {
    if (!phone.trim() || !company.trim() || !content.trim()) {
      setError('Vui lòng điền đầy đủ 3 trường!');
      return;
    }
    setSending(true);
    setError('');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'consult',
          name: company.trim(),
          phone: phone.trim(),
          company: company.trim(),
          need: 'Đặt lịch tư vấn qua ' + note.channel,
          message: content.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gửi yêu cầu thất bại.');
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gửi yêu cầu thất bại.');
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
      <div className="modal" style={{ maxWidth: 460 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--ink1)' }}>💬 Đặt lịch tư vấn</h3>
          <button className="modal-close" style={{ position: 'static' }} onClick={onClose}>
            ✕
          </button>
        </div>
        <p style={{ fontSize: 13, color: 'var(--ink3)', marginBottom: 20 }}>
          Chuyên viên sẽ liên hệ qua {note.channel} trong vòng {note.lead_time}.
        </p>

        {done ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
            <h4 style={{ fontSize: 17, fontWeight: 800, color: 'var(--ink1)', marginBottom: 8 }}>Đã nhận yêu cầu!</h4>
            <p style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.6 }}>
              Chuyên viên sẽ liên hệ {note.channel} <strong>{phone}</strong> trong vòng{' '}
              <strong>{note.lead_time}</strong>.
            </p>
          </div>
        ) : (
          <div>
            {error ? <div className="form-msg err">{error}</div> : null}
            <div className="form-group">
              <label>Số điện thoại {note.channel} *</label>
              <input type="tel" placeholder="0901 234 567" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Tên công ty hoặc Mã số thuế *</label>
              <input
                type="text"
                placeholder="Ví dụ: Công ty TNHH ABC hoặc 0312345678"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Nội dung cần tư vấn *</label>
              <textarea
                rows={3}
                style={{ resize: 'none', height: 80 }}
                placeholder="Ví dụ: Nợ thuế 2,4 tỷ từ 2023, cần giải quyết gấp trước khi xuất cảnh..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>
            <button
              onClick={submit}
              disabled={sending}
              style={{
                width: '100%',
                background: 'var(--a)',
                color: '#fff',
                padding: 13,
                borderRadius: 11,
                fontSize: 15,
                fontWeight: 700,
              }}
            >
              {sending ? 'Đang gửi...' : 'Gửi yêu cầu tư vấn →'}
            </button>
            <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--ink3)', marginTop: 10 }}>
              🔒 Thông tin của bạn được bảo mật tuyệt đối
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
