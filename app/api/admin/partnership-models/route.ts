import { NextResponse } from 'next/server';
import { failure, patchRow, readJson, refreshSite, removeRow, requireAdminResponse, toId } from '@/lib/admin-api';
import { createModel, listModels, updateModel } from '@/lib/data/site-admin';

export async function GET() {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  try {
    return NextResponse.json({ models: await listModels() });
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
    const model = await createModel(body);
    refreshSite();
    return NextResponse.json({ ok: true, model });
  } catch (e) {
    return failure(e, 400);
  }
}

export async function PUT(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const body = await readJson(request);
  if (!body) return failure(new Error('Dữ liệu không hợp lệ.'), 400);
  try {
    const model = await updateModel(toId(body.id), body);
    refreshSite();
    return NextResponse.json({ ok: true, model });
  } catch (e) {
    return failure(e, 400);
  }
}

export async function PATCH(request: Request) {
  const denied = await requireAdminResponse();
  if (denied) return denied;
  const body = await readJson(request);
  if (!body) return failure(new Error('Dữ liệu không hợp lệ.'), 400);
  try {
    await patchRow('partnershipModels', body);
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
    await removeRow('partnershipModels', new URL(request.url).searchParams.get('id'));
    refreshSite();
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e, 400);
  }
}
