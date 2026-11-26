'use client';

import { useState } from 'react';

export default function HomeLeadForm({ needOptions }: { needOptions: string[] }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [need, setNeed] = useState('');
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  const submit = async () => {
    if (!name.trim() || !phone.trim()) {
      setError('Vui lòng điền tên và số điện thoại.');
      return;
    }
    setState('sending');
    setError('');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'home',
          name: name.trim(),
          phone: phone.trim(),
          company: name.trim(),
          need: need || null,
          message: message.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Gửi yêu cầu thất bại.');
      setState('done');
    } catch (e) {
      setState('idle');
      setError(e instanceof Error ? e.message : 'Gửi yêu cầu thất bại.');
    }
  };

  return (
    <div className="hb-form">
      {error ? <div className="form-msg err">{error}</div> : null}
      <input
        type="text"
        placeholder="Tên doanh nghiệp / cá nhân"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input type="tel" placeholder="Số điện thoại liên hệ" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <select value={need} onChange={(e) => setNeed(e.target.value)}>
        <option value="">Nhu cầu hỗ trợ</option>
        {needOptions.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <textarea
        placeholder="Mô tả ngắn tình trạng..."
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      <button
        onClick={submit}
        disabled={state !== 'idle'}
        style={state === 'done' ? { background: 'rgba(255,255,255,.5)' } : undefined}
      >
        {state === 'done' ? '✓ Đã gửi yêu cầu!' : state === 'sending' ? 'Đang gửi...' : 'Gửi yêu cầu tư vấn'}
      </button>
    </div>
  );
}
