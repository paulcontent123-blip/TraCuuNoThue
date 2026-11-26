import 'server-only';
import { CATEGORY_TAGS } from '@/lib/config';
import { fmtDate, slugify } from '@/lib/format';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { TABLES } from '@/lib/supabase/env';
import { supabasePublic } from '@/lib/supabase/server';
import { sanitizeHtml } from '@/lib/sanitize';
import type { Article, ArticleCategory } from '@/lib/types';

type ArticleRow = {
  id: number | string;
  category: string;
  tag: string | null;
  title: string;
  excerpt: string | null;
  body: string | null;
  published_at: string;
};

function toArticle(r: ArticleRow): Article {
  const cat = (r.category ?? 'thue') as ArticleCategory;
  return {
    id: r.id,
    cat,
    tag: r.tag || CATEGORY_TAGS[cat] || 'Pháp luật',
    title: r.title ?? '',
    date: fmtDate(r.published_at),
    excerpt: r.excerpt ?? '',
    body: sanitizeHtml(r.body ?? ''),
  };
}

/** Danh sách bài viết pháp lý (mới nhất trước) */
export async function getArticles(limit = 50): Promise<Article[]> {
  const sb = supabasePublic();
  if (!sb) throw new Error('Chưa cấu hình Supabase nên không tải được bài viết.');
  const { data, error } = await sb
    .from(TABLES.articles)
    .select('id,category,tag,title,excerpt,body,published_at')
    .eq('is_published', true)
    .order('published_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error('Lỗi tải bài viết: ' + error.message);
  return (data ?? []).map((r) => toArticle(r as ArticleRow));
}

/** 4 bài mới nhất cho khối tin tức trang chủ */
export async function getLatestArticles(limit = 4): Promise<Article[]> {
  const all = await getArticles(limit);
  return all.slice(0, limit);
}

export type NewArticleInput = {
  title: string;
  category: ArticleCategory;
  excerpt: string;
  body: string;
  createdBy?: string;
};

/** Đăng bài mới từ admin panel */
export async function createArticle(input: NewArticleInput): Promise<Article> {
  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY nên không thể lưu bài viết.');
  const slug = slugify(input.title) + '-' + Date.now().toString(36);
  const { data, error } = await sb
    .from(TABLES.articles)
    .insert({
      title: input.title,
      category: input.category,
      tag: CATEGORY_TAGS[input.category] ?? 'Pháp luật',
      slug,
      excerpt: input.excerpt,
      body: input.body,
      is_published: true,
      created_by: input.createdBy ?? null,
    })
    .select('id,category,tag,title,excerpt,body,published_at')
    .single();
  if (error) throw new Error('Không lưu được bài viết: ' + error.message);
  return toArticle(data as ArticleRow);
}

/** Danh sách bài cho admin (gồm cả bài ẩn) */
export async function listArticlesForAdmin(limit = 50): Promise<Article[]> {
  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình Supabase nên không tải được bài viết.');
  const { data, error } = await sb
    .from(TABLES.articles)
    .select('id,category,tag,title,excerpt,body,published_at')
    .order('published_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error('Lỗi tải bài viết: ' + error.message);
  return (data ?? []).map((r) => toArticle(r as ArticleRow));
}

export async function deleteArticle(id: string): Promise<void> {
  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình Supabase.');
  const { error } = await sb.from(TABLES.articles).delete().eq('id', id);
  if (error) throw new Error('Không xoá được bài viết: ' + error.message);
}
