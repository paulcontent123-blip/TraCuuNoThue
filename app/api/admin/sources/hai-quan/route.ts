import { NextResponse } from 'next/server';
import { requireAdminResponse } from '@/lib/admin-api';
import { importedNoticeNumbers } from '@/lib/sources/commit';
import { fetchCustomsDetails, fetchCustomsList, SourceError } from '@/lib/sources/customs';

export const runtime = 'nodejs';
export const maxDuration = 60;

function fail(e: unknown) {
  const message = e instanceof SourceError ? e.message : 'Không lấy được dữ liệu từ cổng Hải quan: ' + (e instanceof Error ? e.message.split('\n')[0] : 'lỗi không rõ');
  return NextResponse.json({ error: message }, { status: 502 });
}

/** Danh sách 100 thông báo mới nhất */
export async function GET() {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  try {
    const [notices, imported] = await Promise.all([fetchCustomsList(), importedNoticeNumbers()]);
    return NextResponse.json({
      notices: notices.map((n) => ({ ...n, imported: imported.has(n.number.replace(/\s+/g, '')) })),
    });
  } catch (e) {
    return fail(e);
  }
}

/** Chi tiết của một nhóm nhỏ thông báo (giao diện gọi nhiều lần để hiện tiến độ) */
export async function POST(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as { ids?: unknown } | null;
  const ids = Array.isArray(body?.ids) ? body.ids.map(String).filter((id) => /^\d{1,9}$/.test(id)).slice(0, 8) : [];
  if (!ids.length) return NextResponse.json({ error: 'Thiếu mã thông báo.' }, { status: 400 });
  try {
    return NextResponse.json({ details: await fetchCustomsDetails(ids) });
  } catch (e) {
    return fail(e);
  }
}
