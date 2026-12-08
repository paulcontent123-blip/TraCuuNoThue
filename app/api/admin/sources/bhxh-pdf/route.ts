import { NextResponse } from 'next/server';
import { requireAdminResponse } from '@/lib/admin-api';

export const runtime = 'nodejs';
export const maxDuration = 60;

const HOST = 'tphcm.baohiemxahoi.gov.vn';

/** Chuyển tiếp file PDF từ cổng BHXH TP.HCM (trình duyệt không được tải trực tiếp do khác tên miền) */
export async function GET(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;

  let url: URL;
  try {
    url = new URL(new URL(request.url).searchParams.get('url') ?? '');
  } catch {
    return NextResponse.json({ error: 'Đường link không hợp lệ.' }, { status: 400 });
  }
  // Chỉ cho phép đúng cổng BHXH TP.HCM, tránh bị lợi dụng để gọi địa chỉ khác
  if (url.protocol !== 'https:' || url.hostname !== HOST || url.port || !url.pathname.toLowerCase().endsWith('.pdf')) {
    return NextResponse.json({ error: `Chỉ nhận link file .pdf trên ${HOST}.` }, { status: 400 });
  }

  const res = await fetch(url, { redirect: 'error', cache: 'no-store' }).catch(() => null);
  if (!res?.ok || !res.body) {
    return NextResponse.json({ error: 'Không tải được file từ cổng BHXH. Kiểm tra lại link.' }, { status: 502 });
  }
  return new Response(res.body, { headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store' } });
}
