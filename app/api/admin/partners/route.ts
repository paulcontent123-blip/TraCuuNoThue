import { NextResponse } from 'next/server';
import { failure, patchRow, readJson, refreshSite, removeRow, requireAdminResponse, toId } from '@/lib/admin-api';
import { createPartner, listPartners, renamePartner } from '@/lib/data/site-admin';

export async function GET() {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  try {
    return NextResponse.json({ partners: await listPartners() });
  } catch (e) {
    return failure(e);
  }
}

export async function POST(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const body = await readJson(request);
  if (!body) return failure(new Error('Dữ liệu không hợp lệ.'), 400);
  try {
    await createPartner(String(body.name ?? ''));
    refreshSite();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e, 400);
  }
}

/** PATCH: đổi tên, bật/tắt hiển thị hoặc đổi thứ tự */
export async function PATCH(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const body = await readJson(request);
  if (!body) return failure(new Error('Dữ liệu không hợp lệ.'), 400);
  try {
    if (typeof body.name === 'string') {
      await renamePartner(toId(body.id), body.name);
    } else {
      await patchRow('partners', body);
    }
    refreshSite();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e, 400);
  }
}

export async function DELETE(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  try {
    await removeRow('partners', new URL(request.url).searchParams.get('id'));
    refreshSite();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e, 400);
  }
}
