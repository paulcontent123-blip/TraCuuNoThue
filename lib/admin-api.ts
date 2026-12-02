import 'server-only';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { deleteRow, moveRow, setRowActive } from '@/lib/data/site-admin';

/** Phần dùng chung của các API quản lý nội dung website (Hỗ trợ, Hợp tác, đối tác, form) */

type OrderedTable = 'services' | 'partnershipModels' | 'partners';

/** Chỉ quản trị viên được sửa nội dung website. Trả về phản hồi lỗi nếu không đủ quyền. */
export async function requireAdminResponse(): Promise<NextResponse | null> {
  const user = await requireSession('admin');
  if (user) return null;
  const loggedIn = await requireSession();
  return NextResponse.json(
    { error: loggedIn ? 'Chỉ quản trị viên được quản lý nội dung này.' : 'Chưa đăng nhập.' },
    { status: loggedIn ? 403 : 401 },
  );
}

/**
 * Làm mới ngay các trang công khai. Các trang này được cache 5 phút để nhanh,
 * nên không có bước này thì nội dung vừa sửa phải chờ hết hạn mới hiện.
 */
export function refreshSite(): void {
  revalidatePath('/', 'layout');
}

export function failure(e: unknown, status = 500): NextResponse {
  const message = e instanceof Error ? e.message : 'Có lỗi xảy ra.';
  return NextResponse.json({ error: message }, { status });
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function toId(v: unknown): number {
  const id = Number(v);
  if (!Number.isInteger(id) || id <= 0) throw new Error('Thiếu hoặc sai mã mục cần thao tác.');
  return id;
}

/** PATCH dùng chung: bật/tắt hiển thị hoặc đổi thứ tự lên/xuống */
export async function patchRow(table: OrderedTable, body: Record<string, unknown>): Promise<void> {
  const id = toId(body.id);
  if (typeof body.is_active === 'boolean') {
    await setRowActive(table, id, body.is_active);
    return;
  }
  if (body.move === 'up' || body.move === 'down') {
    await moveRow(table, id, body.move);
    return;
  }
  throw new Error('Yêu cầu không hợp lệ.');
}

export async function removeRow(table: OrderedTable, rawId: string | null): Promise<void> {
  await deleteRow(table, toId(rawId));
}

export { toId };
