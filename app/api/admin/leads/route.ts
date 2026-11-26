import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { listLeads, updateLeadStatus } from '@/lib/data/leads';
import type { Lead } from '@/lib/types';

export async function GET() {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: 'Chưa đăng nhập.' }, { status: 401 });
  try {
    const leads = await listLeads(200);
    return NextResponse.json({ leads });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Lỗi tải leads.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await requireSession();
  if (!user) return NextResponse.json({ error: 'Chưa đăng nhập.' }, { status: 401 });
  let body: { id?: string; status?: Lead['status'] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 });
  }
  const statuses: Lead['status'][] = ['new', 'read', 'done'];
  if (!body.id || !body.status || !statuses.includes(body.status)) {
    return NextResponse.json({ error: 'Thiếu id hoặc trạng thái không hợp lệ.' }, { status: 400 });
  }
  try {
    await updateLeadStatus(body.id, body.status);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Không cập nhật được.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
