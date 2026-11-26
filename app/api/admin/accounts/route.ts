import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { createAccount, deleteAccount, listAccounts, setAccountActive } from '@/lib/data/accounts';
import type { AdminRole } from '@/lib/types';

export async function GET() {
  const user = await requireSession('admin');
  if (!user) return NextResponse.json({ error: 'Chỉ quản trị viên xem được danh sách tài khoản.' }, { status: 403 });
  try {
    const accounts = await listAccounts();
    return NextResponse.json({ accounts });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Lỗi tải tài khoản.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await requireSession('admin');
  if (!user) return NextResponse.json({ error: 'Chỉ quản trị viên được tạo tài khoản.' }, { status: 403 });

  let body: { username?: string; password?: string; role?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 });
  }
  const role = (body.role === 'admin' ? 'admin' : 'editor') as AdminRole;

  try {
    const account = await createAccount({
      username: body.username ?? '',
      password: body.password ?? '',
      role,
    });
    return NextResponse.json({ ok: true, account });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Không tạo được tài khoản.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const user = await requireSession('admin');
  if (!user) return NextResponse.json({ error: 'Chỉ quản trị viên được sửa tài khoản.' }, { status: 403 });
  let body: { id?: string; is_active?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 });
  }
  if (!body.id || typeof body.is_active !== 'boolean') {
    return NextResponse.json({ error: 'Thiếu thông tin cập nhật.' }, { status: 400 });
  }
  if (String(body.id) === user.id) {
    return NextResponse.json({ error: 'Không thể tự khoá tài khoản đang đăng nhập.' }, { status: 400 });
  }
  try {
    await setAccountActive(body.id, body.is_active);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Không cập nhật được.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await requireSession('admin');
  if (!user) return NextResponse.json({ error: 'Chỉ quản trị viên được xoá tài khoản.' }, { status: 403 });
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Thiếu id.' }, { status: 400 });
  if (id === user.id) return NextResponse.json({ error: 'Không thể tự xoá tài khoản đang đăng nhập.' }, { status: 400 });
  try {
    await deleteAccount(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Không xoá được tài khoản.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
