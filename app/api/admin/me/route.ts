import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { hasSupabase, hasSupabaseAdmin } from '@/lib/supabase/env';

/** Trạng thái đăng nhập + cảnh báo nếu Supabase chưa cấu hình */
export async function GET() {
  const user = await getSession();
  return NextResponse.json({
    user,
    supabase: { read: hasSupabase, write: hasSupabaseAdmin },
  });
}
