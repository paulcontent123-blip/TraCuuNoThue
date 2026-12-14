import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { commitImport, parseImportFile } from '@/lib/data/importer';
import type { Dataset } from '@/lib/types';

const DATASETS: Dataset[] = ['tax', 'bhxh', 'xuatcanh'];
const MAX_BYTES = 25 * 1024 * 1024;

/** Ghi dữ liệu từ file Excel/CSV vào Supabase */
export async function POST(request: Request) {
  const user = await requireSession('admin');
  if (!user) return NextResponse.json({ error: 'Chỉ quản trị viên được nhập dữ liệu.' }, { status: 403 });

  const form = await request.formData();
  const file = form.get('file');
  const dataset = String(form.get('dataset') ?? '') as Dataset;
  const replace = String(form.get('replace') ?? '') === 'true';

  if (!(file instanceof File)) return NextResponse.json({ error: 'Chưa chọn file.' }, { status: 400 });
  if (!DATASETS.includes(dataset)) return NextResponse.json({ error: 'Loại dữ liệu không hợp lệ.' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'File vượt quá 25MB.' }, { status: 400 });

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await parseImportFile(dataset, file.name, buffer, {
      defaultPeriod: String(form.get('period') ?? ''),
    });
    if (parsed.missingColumns.length) {
      return NextResponse.json(
        { error: 'File thiếu cột bắt buộc: ' + parsed.missingColumns.join(', ') },
        { status: 400 },
      );
    }
    if (!parsed.rows.length) {
      return NextResponse.json({ error: 'Không có dòng dữ liệu hợp lệ nào để ghi.' }, { status: 400 });
    }
    const result = await commitImport(dataset, parsed.rows, {
      filename: file.name,
      createdBy: user.username,
      replace,
    });
    return NextResponse.json({
      ok: true,
      inserted: result.inserted,
      duplicates: result.duplicates,
      skipped: parsed.totalRows - parsed.rows.length,
      batch: result.batch,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Không ghi được dữ liệu.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
