import { NextResponse } from 'next/server';
import { refreshSite, requireAdminResponse } from '@/lib/admin-api';
import { requireSession } from '@/lib/auth/session';
import { commitBhxhChunk, commitCustoms, type BhxhCommit } from '@/lib/sources/commit';
import type { CustomsNotice } from '@/lib/sources/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

type Body =
  | { source: 'hai-quan'; notices?: CustomsNotice[] }
  | ({ source: 'bhxh' } & Partial<BhxhCommit>);

/** Đưa các dòng đã tick chọn vào dữ liệu tra cứu */
export async function POST(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const user = await requireSession('admin');
  const body = (await request.json().catch(() => null)) as Body | null;

  try {
    if (body?.source === 'hai-quan') {
      const notices = Array.isArray(body.notices) ? body.notices.slice(0, 200) : [];
      if (!notices.length) return NextResponse.json({ error: 'Chưa chọn thông báo nào.' }, { status: 400 });
      const result = await commitCustoms(notices, user!.username);
      refreshSite();
      return NextResponse.json(result);
    }
    if (body?.source === 'bhxh') {
      const period = String(body.period ?? '').trim().slice(0, 30);
      if (!period) return NextResponse.json({ error: 'Vui lòng nhập kỳ dữ liệu.' }, { status: 400 });
      if (!Array.isArray(body.rows) || !body.rows.length || body.rows.length > 2000) {
        return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ.' }, { status: 400 });
      }
      const stamp = body.stamp && !Number.isNaN(Date.parse(body.stamp)) ? body.stamp : undefined;
      const result = await commitBhxhChunk(
        { rows: body.rows, period, stamp, last: body.last === true, replace: body.replace === true, totalRows: Number(body.totalRows) || 0 },
        user!.username,
      );
      if (body.last) refreshSite();
      return NextResponse.json(result);
    }
    return NextResponse.json({ error: 'Nguồn dữ liệu không hợp lệ.' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Không ghi được dữ liệu.' }, { status: 500 });
  }
}
