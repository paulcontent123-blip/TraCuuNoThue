'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Thumb } from '@/components/Thumbs';
import ArticleBody from '@/components/ArticleBody';
import type { Article } from '@/lib/types';

const CATS: Array<{ key: string; label: string }> = [
  { key: 'all', label: '📋 Tất cả' },
  { key: 'thue', label: '🏦 Quy định thuế' },
  { key: 'bhxh', label: '🛡️ Quy định BHXH' },
  { key: 'xuatcanh', label: '✈️ Xuất cảnh' },
  { key: 'phapluat', label: '⚖️ Văn bản pháp luật' },
];

export default function PhapLyClient({ articles }: { articles: Article[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState<Article | null>(null);

  const data = filter === 'all' ? articles : articles.filter((a) => a.cat === filter);

  return (
    <>
      <div className="legal-layout">
        <div className="legal-sidebar">
          <ul className="legal-cats">
            {CATS.map((c) => (
              <li
                key={c.key}
                className={'legal-cat' + (filter === c.key ? ' active' : '')}
                onClick={() => setFilter(c.key)}
              >
                {c.label}
              </li>
            ))}
          </ul>
        </div>
        <div className="legal-articles">
          {data.length ? (
            data.map((a) => (
              <div className="article-card" key={a.id} onClick={() => setOpen(a)}>
                <div className="article-thumb">
                  <Thumb cat={a.cat} />
                </div>
                <div className="article-body">
                  <span className="article-tag">{a.tag}</span>
                  <div className="article-title">{a.title}</div>
                  <div className="article-meta">📅 {a.date}</div>
                  <div className="article-excerpt">{a.excerpt}</div>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-state">
              <div className="es-icon">📄</div>
              <p>Chưa có bài viết trong danh mục này</p>
            </div>
          )}
        </div>
      </div>

      <div
        className={'overlay' + (open ? ' open' : '')}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(null);
        }}
      >
        <div className="modal">
          <button className="modal-close" onClick={() => setOpen(null)}>
            ✕
          </button>
          {open ? (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                <div
                  style={{
                    width: 64,
                    height: 64,
                    flexShrink: 0,
                    background: 'var(--a-bg)',
                    borderRadius: 14,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Thumb cat={open.cat} />
                </div>
                <div>
                  <span
                    style={{
                      background: 'var(--a-bg)',
                      color: 'var(--a)',
                      fontSize: 12,
                      fontWeight: 700,
                      padding: '3px 12px',
                      borderRadius: 20,
                    }}
                  >
                    {open.tag}
                  </span>
                  <h3 style={{ fontSize: 16, fontWeight: 800, color: 'var(--ink1)', marginTop: 6, lineHeight: 1.4 }}>
                    {open.title}
                  </h3>
                </div>
              </div>
              <div className="modal-rows" style={{ marginBottom: 16 }}>
                <div className="modal-row">
                  <span className="mr-label">Ngày đăng</span>
                  <span className="mr-val">{open.date}</span>
                </div>
              </div>
              <ArticleBody body={open.body} />
              <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                <button
                  className="btn-primary-lg"
                  style={{ padding: '10px 24px' }}
                  onClick={() => {
                    setOpen(null);
                    router.push('/ho-tro');
                  }}
                >
                  Tư vấn về vấn đề này →
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
