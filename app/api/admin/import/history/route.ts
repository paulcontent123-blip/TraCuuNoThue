import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { listImportBatches } from '@/lib/data/importer';

export async function GET() {
  const user = await requireSession('admin');
  if (!user) return NextResponse.json({ error: 'Chỉ quản trị viên xem được lịch sử nhập.' }, { status: 403 });
  const batches = await listImportBatches(20);
  return NextResponse.json({ batches });
}
