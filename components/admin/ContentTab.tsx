'use client';

import { useEffect, useState } from 'react';
import { CATEGORY_LABELS } from '@/lib/config';
import type { AdminRole, Article, ArticleCategory } from '@/lib/types';

export default function ContentTab({ role }: { role: AdminRole }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ArticleCategory>('thue');
  const [excerpt, setExcerpt] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);

  const loadArticles = async () => {
    try {
      const res = await fetch('/api/admin/articles', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok) setArticles(json.articles as Article[]);
    } catch {
      /* bỏ qua */
    }
  };

  useEffect(() => {
    void loadArticles();
  }, []);

  const save = async () => {
    if (!title.trim()) {
      setMessage({ text: 'Vui lòng nhập tiêu đề bài viết.', kind: 'err' });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, category, excerpt, body }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Không lưu được bài viết.');
      setMessage({ text: '✓ Đã lưu và đăng bài viết.', kind: 'ok' });
      setTitle('');
      setExcerpt('');
      setBody('');
      void loadArticles();
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Không lưu được bài viết.', kind: 'err' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    const res = await fetch('/api/admin/articles?id=' + encodeURIComponent(id), { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) {
      setMessage({ text: json.error || 'Không xoá được bài viết.', kind: 'err' });
      return;
    }
    setArticles((prev) => prev.filter((a) => String(a.id) !== String(id)));
  };

  return (
    <div>
      <h4 style={{ fontSize: 15, fontWeight: 800, color: 'var(--ink1)', marginBottom: 16 }}>Đăng bài pháp lý mới</h4>
      <div className="admin-form">
        {message ? <div className={'form-msg ' + message.kind}>{message.text}</div> : null}
        <div className="form-group">
          <label>Tiêu đề bài viết</label>
          <input
            type="text"
            placeholder="Ví dụ: Thông tư 80/2021/TT-BTC về khai thuế"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Danh mục</label>
          <select value={category} onChange={(e) => setCategory(e.target.value as ArticleCategory)}>
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Tóm tắt nội dung</label>
          <textarea
            rows={3}
            placeholder="Tóm tắt ngắn gọn nội dung văn bản..."
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Nội dung chi tiết</label>
          <textarea
            rows={6}
            style={{ height: 150 }}
            placeholder="Nội dung đầy đủ của bài viết..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </div>
        <button className="admin-btn" onClick={save} disabled={saving}>
          {saving ? 'Đang lưu...' : 'Lưu & Đăng bài'}
        </button>
      </div>

      <h4 style={{ fontSize: 15, fontWeight: 800, color: 'var(--ink1)', margin: '28px 0 12px' }}>
        Bài viết đã đăng ({articles.length})
      </h4>
      {!articles.length ? (
        <p className="admin-hint">Chưa có bài viết nào.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tiêu đề</th>
                <th>Danh mục</th>
                <th>Ngày đăng</th>
                {role === 'admin' ? <th></th> : null}
              </tr>
            </thead>
            <tbody>
              {articles.map((a) => (
                <tr key={a.id}>
                  <td style={{ maxWidth: 320 }}>{a.title}</td>
                  <td>{CATEGORY_LABELS[a.cat] ?? a.cat}</td>
                  <td>{a.date}</td>
                  {role === 'admin' ? (
                    <td>
                      <button className="btn-mini danger" onClick={() => remove(String(a.id))}>
                        Xoá
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
