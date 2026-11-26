import { NextResponse } from 'next/server';
import { verifyCredentials } from '@/lib/data/accounts';
import { createSession } from '@/lib/auth/session';
import { clearRateLimit, clientIp, isRateLimited } from '@/lib/data/ratelimit';

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limitKey = `login:${ip}`;

  // Chặn dò mật khẩu: tối đa 10 lần thử / 15 phút / IP
  if (await isRateLimited(limitKey, { max: 10, windowSeconds: 900 })) {
    return NextResponse.json(
      { error: 'Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.' },
      { status: 429 },
    );
  }

  let body: { username?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 });
  }

  const username = (body.username ?? '').trim();
  const password = body.password ?? '';
  if (!username || !password) {
    return NextResponse.json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' }, { status: 400 });
  }

  try {
    const user = await verifyCredentials(username, password);
    if (!user) {
      return NextResponse.json({ error: 'Tên đăng nhập hoặc mật khẩu không đúng.' }, { status: 401 });
    }
    await createSession(user);
    // Đăng nhập đúng thì xoá bộ đếm để lần sau không bị tính dồn
    await clearRateLimit(limitKey);
    return NextResponse.json({ ok: true, user });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Lỗi đăng nhập.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
