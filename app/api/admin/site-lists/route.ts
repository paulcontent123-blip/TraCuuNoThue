import { NextResponse } from 'next/server';
import { failure, readJson, refreshSite, requireAdminResponse } from '@/lib/admin-api';
import { getListSettings, setListSetting } from '@/lib/data/site-admin';

/** Các lựa chọn trong form: "Nhu cầu hỗ trợ" (trang chủ) và "Hình thức hợp tác" (trang Hợp tác) */
export async function GET() {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  try {
    return NextResponse.json(await getListSettings());
  } catch (e) {
    return failure(e);
  }
}

export async function PUT(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const body = await readJson(request);
  if (!body) return failure(new Error('Dữ liệu không hợp lệ.'), 400);
  try {
    const list = await setListSetting(String(body.key ?? ''), body.value);
    refreshSite();
    return NextResponse.json({ ok: true, list });
  } catch (e) {
    return failure(e, 400);
  }
}
