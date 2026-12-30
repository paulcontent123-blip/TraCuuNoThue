'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BHXH_ENABLED } from '@/lib/config';

export default function HeroSearch() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [type, setType] = useState('tax');

  const go = () => {
    const params = new URLSearchParams({ tab: type });
    if (q.trim()) params.set('q', q.trim());
    router.push('/tra-cuu?' + params.toString());
  };

  return (
    <div className="search-box">
      <input
        type="text"
        inputMode="numeric"
        placeholder="Số CCCD hoặc mã số thuế..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') go();
        }}
      />
      <select value={type} onChange={(e) => setType(e.target.value)}>
        <option value="tax">Nợ thuế</option>
        {BHXH_ENABLED ? <option value="bhxh">Nợ BHXH</option> : null}
        <option value="xuatcanh">Cấm xuất cảnh</option>
      </select>
      <button onClick={go}>Tra cứu ngay</button>
    </div>
  );
}
