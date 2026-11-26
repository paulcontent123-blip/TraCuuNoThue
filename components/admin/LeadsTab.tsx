'use client';

import { useEffect, useState } from 'react';
import { timeAgo } from '@/lib/format';
import type { Lead } from '@/lib/types';

const SOURCE_LABELS: Record<string, string> = {
  home: 'Form trang chủ',
  consult: 'Đặt lịch tư vấn',
  partner: 'Đăng ký hợp tác',
};

export default function LeadsTab() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/leads', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Lỗi tải leads.');
      setLeads(json.leads as Lead[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lỗi tải leads.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const mark = async (lead: Lead, status: Lead['status']) => {
    setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, status } : l)));
    const res = await fetch('/api/admin/leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: lead.id, status }),
    });
    if (!res.ok) void load();
  };

  const shown = filter === 'all' ? leads : leads.filter((l) => l.status === filter);
  const newCount = leads.filter((l) => l.status === 'new').length;

  return (
    <div>
      <h4 style={{ fontSize: 15, fontWeight: 800, color: 'var(--ink1)', marginBottom: 16 }}>
        Danh sách leads gửi về
        <span
          style={{
            background: 'var(--a-bg)',
            color: 'var(--a)',
            fontSize: 12,
            padding: '2px 10px',
            borderRadius: 20,
            marginLeft: 6,
          }}
        >
          {newCount} mới
        </span>
      </h4>

      <div className="admin-select-row">
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Tất cả ({leads.length})</option>
          <option value="new">Mới</option>
          <option value="read">Đã xem</option>
          <option value="done">Đã xử lý</option>
        </select>
        <button className="btn-mini" onClick={load}>
          ↻ Tải lại
        </button>
      </div>

      {error ? <div className="form-msg err">{error}</div> : null}

      {loading ? (
        <div className="tc-loading">
          <span className="spinner" />
          Đang tải...
        </div>
      ) : !shown.length ? (
        <div className="empty-state">
          <div className="es-icon">📭</div>
          <p>Chưa có yêu cầu nào</p>
        </div>
      ) : (
        <div className="admin-leads">
          {shown.map((lead) => (
            <div className={'lead-card' + (lead.status !== 'new' ? ' read' : '')} key={lead.id}>
              <div className="lead-card-top">
                <span className="lead-name">{lead.name}</span>
                <span className="lead-time">{timeAgo(lead.created_at)}</span>
              </div>
              <div className="lead-info">
                <span>📞 {lead.phone}</span>
                {lead.email ? <span>✉️ {lead.email}</span> : null}
                {lead.need ? <span>📋 {lead.need}</span> : null}
                <span>🔗 {SOURCE_LABELS[lead.source] ?? lead.source}</span>
                {lead.status === 'new' ? <span className="lead-badge">Mới</span> : null}
                {lead.status === 'done' ? (
                  <span className="lead-badge" style={{ background: 'rgba(22,163,74,.12)', color: 'var(--green)' }}>
                    Đã xử lý
                  </span>
                ) : null}
              </div>
              {lead.message ? <div className="lead-note">{lead.message}</div> : null}
              <div className="admin-row-actions" style={{ marginTop: 10 }}>
                {lead.status !== 'read' ? (
                  <button className="btn-mini" onClick={() => mark(lead, 'read')}>
                    Đánh dấu đã xem
                  </button>
                ) : null}
                {lead.status !== 'done' ? (
                  <button className="btn-mini" onClick={() => mark(lead, 'done')}>
                    Đã xử lý
                  </button>
                ) : null}
                <a className="btn-mini" href={'tel:' + lead.phone.replace(/\s/g, '')}>
                  Gọi
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
