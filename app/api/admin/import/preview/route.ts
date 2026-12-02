import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { datasetColumns, parseImportFile } from '@/lib/data/importer';
import type { Dataset } from '@/lib/types';

const DATASETS: Dataset[] = ['tax', 'bhxh', 'xuatcanh'];
const MAX_BYTES = 25 * 1024 * 1024; // 25MB

/** Đọc thử file Excel/CSV và trả về 10 dòng đầu để kiểm tra trước khi ghi */
export async function POST(request: Request) {
  const user = await requireSession('admin');
  if (!user) return NextResponse.json({ error: 'Chỉ quản trị viên được nhập dữ liệu.' }, { status: 403 });

  const form = await request.formData();
  const file = form.get('file');
  const dataset = String(form.get('dataset') ?? '') as Dataset;

  if (!(file instanceof File)) return NextResponse.json({ error: 'Chưa chọn file.' }, { status: 400 });
  if (!DATASETS.includes(dataset)) return NextResponse.json({ error: 'Loại dữ liệu không hợp lệ.' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'File vượt quá 25MB.' }, { status: 400 });

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await parseImportFile(dataset, file.name, buffer, {
      defaultPeriod: String(form.get('period') ?? ''),
    });
    return NextResponse.json({
      dataset,
      filename: file.name,
      headers: parsed.headers,
      expectedColumns: datasetColumns(dataset),
      missingColumns: parsed.missingColumns,
      errors: parsed.errors,
      duplicatesRemoved: parsed.duplicatesRemoved,
      ignoredColumns: parsed.ignoredColumns,
      defaultPeriodApplied: parsed.defaultPeriodApplied,
      preview: parsed.preview,
      validRows: parsed.rows.length,
      totalRows: parsed.totalRows,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Không đọc được file.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
