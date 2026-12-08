'use client';

import { useState } from 'react';
import BhxhSource from './sources/BhxhSource';
import CustomsSource from './sources/CustomsSource';

const SOURCES = [
  { id: 'hq', label: 'Hải quan · Tạm hoãn xuất cảnh' },
  { id: 'bhxh', label: 'BHXH TP.HCM · Nợ BHXH' },
] as const;

export default function SourcesTab() {
  const [source, setSource] = useState<(typeof SOURCES)[number]['id']>('hq');
  return (
    <div>
      <div className="src-switch">
        {SOURCES.map((s) => (
          <button key={s.id} type="button" className={'btn-mini' + (source === s.id ? ' primary' : '')} onClick={() => setSource(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      {/* Giữ cả hai trong DOM để không mất dữ liệu đã lấy khi chuyển nguồn */}
      <div hidden={source !== 'hq'}>
        <CustomsSource />
      </div>
      <div hidden={source !== 'bhxh'}>
        <BhxhSource />
      </div>
    </div>
  );
}
