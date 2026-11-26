import { NextResponse } from 'next/server';
import { createLead } from '@/lib/data/leads';
import { clientIp, isRateLimited } from '@/lib/data/ratelimit';
import type { LeadSource } from '@/lib/types';

const SOURCES: LeadSource[] = ['home', 'consult', 'partner'];

export async function POST(request: Request) {
  const ip = clientIp(request);

  // Chống gửi hàng loạt: tối đa 5 yêu cầu / 10 phút / IP
  if (await isRateLimited(`lead:${ip}`, { max: 5, windowSeconds: 600 })) {
    return NextResponse.json(
      { error: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.' },
      { status: 429 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 });
  }

  const str = (v: unknown, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const name = str(body.name, 200);
  const phone = str(body.phone, 40);
  const source = (SOURCES.includes(body.source as LeadSource) ? body.source : 'home') as LeadSource;

  if (!name || !phone) {
    return NextResponse.json({ error: 'Vui lòng điền tên và số điện thoại.' }, { status: 400 });
  }
  if (!/^[0-9+\s().-]{8,20}$/.test(phone)) {
    return NextResponse.json({ error: 'Số điện thoại không hợp lệ.' }, { status: 400 });
  }

  try {
    const lead = await createLead({
      source,
      name,
      phone,
      email: str(body.email, 200) || null,
      company: str(body.company, 200) || null,
      need: str(body.need, 200) || null,
      message: str(body.message, 2000) || null,
      ip,
    });
    return NextResponse.json({ ok: true, id: lead.id });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Không gửi được yêu cầu.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
