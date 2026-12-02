import { NextResponse } from 'next/server';
import { refreshSite } from '@/lib/admin-api';
import { requireSession } from '@/lib/auth/session';
import { createArticle, deleteArticle, listArticlesForAdmin, updateArticle } from '@/lib/data/articles';
import type { ArticleCategory } from '@/lib/types';

const CATS: ArticleCategory[] = ['thue', 'bhxh', 'xuatcanh', 'phapluat'];

type Body = {
  id?: number | string;
  title?: string;
  category?: string;
  excerpt?: string;
  body?: string;
  show_toc?: boolean;
  published_at?: string;
};

/** Ngày đăng hợp lệ dạng yyyy-mm-dd (không nhận ngày không tồn tại như 2026-02-31) */
function validDate(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** Kiểm tra dữ liệu dùng chung cho đăng mới và sửa bài */
function validate(body: Body) {
  const title = (body.title ?? '').trim();
  const category = (body.category ?? 'thue') as ArticleCategory;
  const content = (body.body ?? '').trim();
  const publishedAt = (body.published_at ?? '').trim();

  if (!title) return { error: 'Vui lòng nhập tiêu đề bài viết.' };
  if (!CATS.includes(category)) return { error: 'Danh mục không hợp lệ.' };
  if (!content) return { error: 'Vui lòng nhập nội dung bài viết.' };
  if (content.length > 500_000) return { error: 'Nội dung bài viết quá dài.' };
  if (publishedAt && !validDate(publishedAt)) return { error: 'Ngày đăng không hợp lệ.' };

  return {
    value: {
      title,
      category,
      excerpt: (body.excerpt ?? '').trim(),
      body: content,
      showToc: body.show_toc === true,
      publishedAt: publishedAt || undefined,
    },
  };
}

async function readBody(request: Request): Promise<Body | null> {
  try {
    return (await request.json()) as Body;
  } catch {
    return null;
  }
}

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

  const body = await readBody(request);
  if (!body) return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 });
  const checked = validate(body);
  if (checked.error) return NextResponse.json({ error: checked.error }, { status: 400 });

  try {
    const article = await createArticle({ ...checked.value!, createdBy: user.username });
    refreshSite();
    return NextResponse.json({ ok: true, article });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Không lưu được bài viết.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** Sửa một bài đã đăng (quản trị viên và biên tập viên đều được sửa) */
export async function PUT(request: Request) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: 'Chưa đăng nhập.' }, { status: 401 });

  const body = await readBody(request);
  if (!body) return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 });
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Thiếu mã bài viết cần sửa.' }, { status: 400 });
  }
  const checked = validate(body);
  if (checked.error) return NextResponse.json({ error: checked.error }, { status: 400 });

  try {
    const article = await updateArticle(id, { ...checked.value!, createdBy: user.username });
    refreshSite();
    return NextResponse.json({ ok: true, article });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Không lưu được bài viết.';
    const notFound = message.startsWith('Không tìm thấy');
    return NextResponse.json({ error: message }, { status: notFound ? 404 : 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await requireSession('admin');
  if (!user) return NextResponse.json({ error: 'Chỉ quản trị viên được xoá bài viết.' }, { status: 403 });
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Thiếu id.' }, { status: 400 });
  try {
    await deleteArticle(id);
    refreshSite();
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Không xoá được bài viết.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
