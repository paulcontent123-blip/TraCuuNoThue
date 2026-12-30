import { NextResponse } from 'next/server';
import { BHXH_ENABLED, PAGE_SIZE } from '@/lib/config';
import { getBhxhDebts, getExitBans, getTaxDebts } from '@/lib/data/lookup';
import { clientIp, isLookupLimited, LOOKUP_LIMIT_MESSAGE } from '@/lib/data/ratelimit';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const tab = url.searchParams.get('tab') ?? 'tax';
  const q = url.searchParams.get('q') ?? '';
  const page = Math.max(1, Number(url.searchParams.get('page') ?? '1') || 1);

  if (await isLookupLimited(clientIp(request), tab)) {
    return NextResponse.json({ error: LOOKUP_LIMIT_MESSAGE }, { status: 429 });
  }

  try {
    if (tab === 'bhxh' && BHXH_ENABLED) {
      const data = await getBhxhDebts({ q, page, pageSize: PAGE_SIZE });
      return NextResponse.json(data);
    }
    if (tab === 'xuatcanh') {
      const data = await getExitBans({ q, page, pageSize: PAGE_SIZE });
      return NextResponse.json(data);
    }
    const data = await getTaxDebts({ q, page, pageSize: PAGE_SIZE });
    return NextResponse.json(data);
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Lỗi tra cứu.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
