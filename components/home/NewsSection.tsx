'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Thumb } from '@/components/Thumbs';
import { htmlToText, looksLikeHtml } from '@/lib/sanitize';
import type { Article } from '@/lib/types';

export default function NewsSection({ articles }: { articles: Article[] }) {
  const [idx, setIdx] = useState(0);
  if (!articles.length) return null;
  const nav = (d: number) => setIdx((i) => (i + d + articles.length) % articles.length);
  const cur = articles[idx];
  // Bài văn bản thuần (như bản thiết kế) hiện đủ nội dung; bài soạn bằng trình soạn thảo là HTML
  // dài nên chỉ hiện phần tóm tắt.
  const preview = looksLikeHtml(cur.body) ? cur.excerpt || htmlToText(cur.body).slice(0, 300) : cur.body;

  return (
    <div className="news-layout">
      <div className="news-list">
        {articles.map((a, i) => (
          <div
            key={a.id}
            className={'news-list-item' + (i === idx ? ' active' : '')}
            onClick={() => setIdx(i)}
          >
            <div className="nli-thumb">
              <Thumb cat={a.cat} />
            </div>
            <div>
              <div className="nli-date">{a.date}</div>
              <div className="nli-title">{a.title}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="news-panel">
        <div className="news-slides">
          <div className="news-slide active">
            <div className="ns-img">
              <Thumb cat={cur.cat} />
              <span className="ns-img-label">{cur.tag}</span>
            </div>
            <div className="ns-title">{cur.title}</div>
            <div className="ns-date">{cur.date}</div>
            <div className="ns-body">{preview}</div>
          </div>
        </div>
        <div className="ns-nav">
          <div className="ns-dots">
            {articles.map((a, i) => (
              <div key={a.id} className={'ns-dot' + (i === idx ? ' active' : '')} onClick={() => setIdx(i)} />
            ))}
          </div>
          <button className="ns-btn" onClick={() => nav(-1)}>
            ←
          </button>
          <button className="ns-btn" onClick={() => nav(1)}>
            →
          </button>
          <Link href="/phap-ly" className="ns-read">
            Xem tất cả
          </Link>
        </div>
      </div>
    </div>
  );
}
