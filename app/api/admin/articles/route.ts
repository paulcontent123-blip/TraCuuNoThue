import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { createArticle, deleteArticle, listArticlesForAdmin } from '@/lib/data/articles';
import type { ArticleCategory } from '@/lib/types';

const CATS: ArticleCategory[] = ['thue', 'bhxh', 'xuatcanh', 'phapluat'];

export async function GET() {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: 'Chưa đăng nhập.' }, { status: 401 });
  try {
    const articles = await listArticlesForAdmin(100);
    return NextResponse.json({ articles });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Lỗi tải bài viết.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: 'Chưa đăng nhập.' }, { status: 401 });

  let body: { title?: string; category?: string; excerpt?: string; body?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 });
  }

  const title = (body.title ?? '').trim();
  const category = (body.category ?? 'thue') as ArticleCategory;
  if (!title) return NextResponse.json({ error: 'Vui lòng nhập tiêu đề bài viết.' }, { status: 400 });
  if (!CATS.includes(category)) return NextResponse.json({ error: 'Danh mục không hợp lệ.' }, { status: 400 });

  try {
    const article = await createArticle({
      title,
      category,
      excerpt: (body.excerpt ?? '').trim(),
      body: (body.body ?? '').trim(),
      createdBy: user.username,
    });
    return NextResponse.json({ ok: true, article });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Không lưu được bài viết.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await requireSession('admin');
  if (!user) return NextResponse.json({ error: 'Chỉ quản trị viên được xoá bài viết.' }, { status: 403 });
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Thiếu id.' }, { status: 400 });
  try {
    await deleteArticle(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Không xoá được bài viết.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
