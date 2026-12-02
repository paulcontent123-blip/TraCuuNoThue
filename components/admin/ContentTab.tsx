'use client';

import { useEffect, useState } from 'react';
import RichTextEditor from '@/components/admin/RichTextEditor';
import { CATEGORY_LABELS } from '@/lib/config';
import { looksLikeHtml } from '@/lib/sanitize';
import { stripTocMarker, wantsToc } from '@/lib/toc';
import type { AdminRole, Article, ArticleCategory } from '@/lib/types';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Đưa nội dung bài vào trình soạn thảo. Bài soạn bằng trình soạn thảo hoặc chuyển từ WordPress
 * đã là HTML; bài văn bản thuần (như các bài mẫu ban đầu) được chuyển thành các đoạn <p>
 * để hiện đúng ngắt đoạn.
 */
function toEditorHtml(body: string): string {
  const clean = stripTocMarker(body);
  if (looksLikeHtml(clean)) return clean;
  return clean
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => '<p>' + escapeHtml(p).replace(/\n/g, '<br>') + '</p>')
    .join('');
}

export default function ContentTab({ role }: { role: AdminRole }) {
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ArticleCategory>('thue');
  const [excerpt, setExcerpt] = useState('');
  const [body, setBody] = useState('');
  const [showToc, setShowToc] = useState(false);
  const [publishedAt, setPublishedAt] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);

  const editing = editingId !== null;
  const dirty = !!(title.trim() || excerpt.trim() || body.trim());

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

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('thue');
    setExcerpt('');
    setBody('');
    setShowToc(false);
    setPublishedAt('');
  };

  const scrollTop = () => {
    document.querySelector('.admin-body')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Nạp một bài đã đăng vào form để sửa */
  const startEdit = (a: Article) => {
    if (String(editingId) === String(a.id)) {
      scrollTop();
      return;
    }
    if (dirty && !window.confirm('Bạn đang soạn dở một nội dung. Bỏ nội dung đó để sửa bài này?')) return;
    setMessage(null);
    setEditingId(a.id);
    setTitle(a.title);
    setCategory(a.cat);
    setExcerpt(a.excerpt);
    setBody(toEditorHtml(a.body));
    setShowToc(wantsToc(a.body));
    setPublishedAt(a.publishedAt || '');
    scrollTop();
  };

  const cancelEdit = () => {
    resetForm();
    setMessage(null);
  };

  const save = async () => {
    if (!title.trim()) {
      setMessage({ text: 'Vui lòng nhập tiêu đề bài viết.', kind: 'err' });
      return;
    }
    if (!body.trim()) {
      setMessage({ text: 'Vui lòng nhập nội dung bài viết.', kind: 'err' });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/articles', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editing ? { id: editingId } : {}),
          title,
          category,
          excerpt,
          body,
          show_toc: showToc,
          published_at: publishedAt,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Không lưu được bài viết.');
      setMessage({
        text: editing ? '✓ Đã cập nhật bài viết. Trang web đã cập nhật.' : '✓ Đã lưu và đăng bài viết.',
        kind: 'ok',
      });
      resetForm();
      void loadArticles();
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Không lưu được bài viết.', kind: 'err' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (a: Article) => {
    if (!window.confirm(`Xoá bài “${a.title}”? Thao tác này không hoàn tác được.`)) return;
    const res = await fetch('/api/admin/articles?id=' + encodeURIComponent(String(a.id)), { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) {
      setMessage({ text: json.error || 'Không xoá được bài viết.', kind: 'err' });
      return;
    }
    if (String(editingId) === String(a.id)) resetForm();
    setArticles((prev) => prev.filter((x) => String(x.id) !== String(a.id)));
  };

  return (
    <div>
      <h4 style={{ fontSize: 15, fontWeight: 800, color: 'var(--ink1)', marginBottom: 16 }}>
        {editing ? 'Sửa bài viết' : 'Đăng bài pháp lý mới'}
      </h4>

      {editing ? (
        <div className="editing-banner">
          <span>
            ✏️ Đang sửa bài: <b>{articles.find((a) => String(a.id) === String(editingId))?.title ?? title}</b>
          </span>
          <button type="button" className="btn-mini" onClick={cancelEdit} disabled={saving}>
            Huỷ sửa
          </button>
        </div>
      ) : null}

      <div className="admin-form wide">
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
        <div className="form-row-2">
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
            <label>Ngày đăng (hiển thị trên bài)</label>
            <input type="date" value={publishedAt} onChange={(e) => setPublishedAt(e.target.value)} />
            <p className="admin-hint" style={{ margin: '4px 0 0' }}>
              {editing ? 'Xoá trống để giữ nguyên ngày cũ.' : 'Để trống sẽ dùng ngày hôm nay.'}
            </p>
          </div>
        </div>
        <div className="form-group">
          <label>Tóm tắt nội dung</label>
          <textarea
            rows={3}
            placeholder="Tóm tắt ngắn gọn nội dung văn bản... (để trống sẽ tự lấy từ đầu bài viết)"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="toc-check">
            <input type="checkbox" checked={showToc} onChange={(e) => setShowToc(e.target.checked)} />
            Hiển thị mục lục (table of contents) đầu bài viết
          </label>
          <label>Nội dung bài viết</label>
          <RichTextEditor value={body} onChange={setBody} placeholder="Nội dung đầy đủ của bài viết..." />
          {showToc ? (
            <p className="admin-hint" style={{ marginTop: 8 }}>
              Mục lục được tạo từ các tiêu đề H1, H2, H3 trong bài và chỉ hiện khi bài có từ 2 tiêu đề trở lên.
            </p>
          ) : null}
        </div>
        <div className="form-actions">
          <button className="admin-btn" onClick={save} disabled={saving}>
            {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Lưu & Đăng bài'}
          </button>
          {editing ? (
            <button type="button" className="btn-mini" onClick={cancelEdit} disabled={saving}>
              Huỷ
            </button>
          ) : null}
        </div>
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
                <th style={{ width: 130 }}></th>
              </tr>
            </thead>
            <tbody>
              {articles.map((a) => (
                <tr key={a.id} className={String(editingId) === String(a.id) ? 'row-editing' : ''}>
                  <td style={{ maxWidth: 320 }}>{a.title}</td>
                  <td>{CATEGORY_LABELS[a.cat] ?? a.cat}</td>
                  <td>{a.date}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button type="button" className="btn-mini" onClick={() => startEdit(a)} disabled={saving}>
                        Sửa
                      </button>
                      {role === 'admin' ? (
                        <button type="button" className="btn-mini danger" onClick={() => remove(a)} disabled={saving}>
                          Xoá
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
