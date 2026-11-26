import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { TABLES } from '@/lib/supabase/env';
import { clientIp, isRateLimited } from '@/lib/data/ratelimit';

/** Nhận email đăng ký nhận thông báo khi app ra mắt */
export async function POST(request: Request) {
  const ip = clientIp(request);
  if (await isRateLimited(`app-sub:${ip}`, { max: 5, windowSeconds: 600 })) {
    return NextResponse.json(
      { error: 'Bạn đã gửi quá nhiều lần. Vui lòng thử lại sau ít phút.' },
      { status: 429 },
    );
  }

  let body: { email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 });
  }

  const email = (body.email ?? '').trim().toLowerCase().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return NextResponse.json({ error: 'Email không hợp lệ.' }, { status: 400 });
  }

  const sb = supabaseAdmin();
  if (!sb) {
    return NextResponse.json(
      { error: 'Chưa cấu hình Supabase nên chưa lưu được email.' },
      { status: 500 },
    );
  }

  const { error } = await sb
    .from(TABLES.appSubscribers)
    .upsert({ email, source: 'app_modal', ip }, { onConflict: 'email' });
  if (error) {
    return NextResponse.json({ error: 'Không lưu được email: ' + error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
