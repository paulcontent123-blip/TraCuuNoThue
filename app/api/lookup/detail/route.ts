import { NextResponse } from 'next/server';
import {
  crossCheckBhxh,
  crossCheckTax,
  getBhxhDebtById,
  getTaxDebtById,
} from '@/lib/data/lookup';

/** Chi tiết 1 bản ghi + đối chiếu chéo thuế ↔ BHXH */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const type = url.searchParams.get('type') ?? 'tax';
  const id = url.searchParams.get('id') ?? '';
  if (!id) return NextResponse.json({ error: 'Thiếu id.' }, { status: 400 });

  try {
    if (type === 'bhxh') {
      const record = await getBhxhDebtById(id);
      if (!record) return NextResponse.json({ error: 'Không tìm thấy bản ghi.' }, { status: 404 });
      const cross = await crossCheckTax(record.name);
      return NextResponse.json({ type, record, cross });
    }
    const record = await getTaxDebtById(id);
    if (!record) return NextResponse.json({ error: 'Không tìm thấy bản ghi.' }, { status: 404 });
    const cross = await crossCheckBhxh(record.name);
    return NextResponse.json({ type, record, cross });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Lỗi tra cứu chi tiết.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
