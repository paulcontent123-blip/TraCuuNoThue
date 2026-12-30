import 'server-only';
import Papa from 'papaparse';
import ExcelJS from 'exceljs';
import { TAX_ID_PATTERN } from '@/lib/config';
import { digitsOnly, normalize } from '@/lib/format';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { TABLES } from '@/lib/supabase/env';
import type { Dataset, ImportBatch } from '@/lib/types';

/** Bộ cột cho từng loại dữ liệu + các tên tiêu đề được chấp nhận */
type FieldSpec = {
  key: string;
  label: string;
  aliases: string[];
  required?: boolean;
  type?: 'text' | 'number' | 'money' | 'date';
};

const SPECS: Record<Dataset, { table: () => string; label: string; fields: FieldSpec[] }> = {
  tax: {
    table: () => TABLES.taxDebts,
    label: 'Nợ thuế',
    fields: [
      { key: 'mst', label: 'Mã số thuế', aliases: ['ma so thue', 'mst', 'tax code', 'ma thue'], required: true },
      { key: 'name', label: 'Tên doanh nghiệp', aliases: ['ten doanh nghiep', 'ten nguoi nop thue', 'ten cong ty', 'ten dn', 'ten', 'name', 'company', 'company name'], required: true },
      { key: 'address', label: 'Địa chỉ', aliases: ['dia chi', 'address', 'adress', 'addr'] },
      { key: 'amount', label: 'Số tiền nợ', aliases: ['so tien no', 'tien no', 'so no', 'no thue', 'amount', 'so tien', 'money', 'debt'], type: 'money', required: true },
      { key: 'period', label: 'Kỳ', aliases: ['ky', 'ky cong bo', 'period', 'thang'], required: true },
      { key: 'source', label: 'Nguồn', aliases: ['nguon', 'source', 'co quan'] },
    ],
  },
  bhxh: {
    table: () => TABLES.bhxhDebts,
    label: 'Nợ BHXH',
    fields: [
      { key: 'mst', label: 'Mã số thuế', aliases: ['ma so thue', 'mst', 'tax code', 'ma thue'] },
      { key: 'name', label: 'Tên doanh nghiệp', aliases: ['ten doanh nghiep', 'ten don vi', 'ten cong ty', 'ten dn', 'ten', 'name', 'company', 'company name'], required: true },
      { key: 'address', label: 'Địa chỉ', aliases: ['dia chi', 'address', 'adress', 'addr'] },
      { key: 'amount', label: 'Số tiền nợ', aliases: ['so tien no', 'tien no', 'so no', 'amount', 'so tien', 'money', 'debt'], type: 'money', required: true },
      { key: 'workers', label: 'Số lao động', aliases: ['so nld', 'so nguoi lao dong', 'so lao dong', 'so ld', 'workers', 'employees'], type: 'number' },
      { key: 'months', label: 'Số tháng nợ', aliases: ['so thang', 'so thang no', 'thang no', 'months', 'month'], type: 'number' },
      { key: 'agency', label: 'Cơ quan quản lý', aliases: ['co quan quan ly', 'bhxh quan ly', 'don vi quan ly', 'agency'] },
      { key: 'period', label: 'Kỳ', aliases: ['ky', 'ky cong bo', 'period', 'thang'], required: true },
    ],
  },
  xuatcanh: {
    table: () => TABLES.exitBans,
    label: 'Cấm xuất cảnh',
    fields: [
      { key: 'full_name', label: 'Họ và tên', aliases: ['ho va ten', 'ho ten', 'ten', 'full name', 'name'], required: true },
      { key: 'birth_year', label: 'Năm sinh', aliases: ['nam sinh', 'birth year', 'nam'] },
      { key: 'id_number', label: 'CMND/CCCD', aliases: ['cmnd cccd', 'cccd', 'cmnd', 'so cccd', 'so cmnd', 'id number'] },
      { key: 'company_mst', label: 'MST công ty', aliases: ['mst cong ty', 'ma so thue cong ty', 'mst doanh nghiep', 'ma so thue doanh nghiep', 'mst', 'ma so thue'] },
      { key: 'reason', label: 'Lý do', aliases: ['ly do', 'reason', 'noi dung'] },
      { key: 'authority', label: 'Cơ quan ban hành', aliases: ['co quan ban hanh', 'co quan', 'authority'] },
      { key: 'effective_from', label: 'Hiệu lực', aliases: ['hieu luc', 'ngay hieu luc', 'tu ngay', 'effective'], type: 'date' },
    ],
  },
};

export type ParsedImport = {
  dataset: Dataset;
  headers: string[];
  mapping: Record<string, number>;
  rows: Record<string, unknown>[];
  preview: Record<string, unknown>[];
  errors: string[];
  missingColumns: string[];
  /** Số dòng bị loại vì trùng khoá (mst, period) ngay trong file */
  duplicatesRemoved: number;
  /** Cột trong file không dùng cho loại dữ liệu này nên bị bỏ qua */
  ignoredColumns: string[];
  /** Kỳ mặc định đã được áp dụng cho các dòng không có giá trị Kỳ */
  defaultPeriodApplied: string | null;
  totalRows: number;
};

/** Đọc file CSV / Excel thành ma trận chuỗi */
export async function readTable(filename: string, buffer: Buffer): Promise<string[][]> {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.csv') || lower.endsWith('.txt')) {
    let text = buffer.toString('utf8');
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    const parsed = Papa.parse<string[]>(text, { skipEmptyLines: true });
    return (parsed.data ?? []).map((row) => row.map((c) => String(c ?? '').trim()));
  }
  if (lower.endsWith('.xlsx') || lower.endsWith('.xlsm')) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer as unknown as ArrayBuffer);
    const ws = wb.worksheets[0];
    if (!ws) return [];
    const out: string[][] = [];
    ws.eachRow({ includeEmpty: false }, (row) => {
      const values: string[] = [];
      const max = Math.max(row.cellCount, 1);
      for (let i = 1; i <= max; i += 1) {
        const cell = row.getCell(i);
        values.push(cellToString(cell.value));
      }
      if (values.some((v) => v !== '')) out.push(values);
    });
    return out;
  }
  throw new Error('Chỉ hỗ trợ file .csv, .xlsx — hãy lưu lại file dưới một trong hai định dạng này.');
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    const p = (x: number) => String(x).padStart(2, '0');
    return p(value.getDate()) + '/' + p(value.getMonth() + 1) + '/' + value.getFullYear();
  }
  if (typeof value === 'object') {
    const v = value as unknown as Record<string, unknown>;
    if ('text' in v) return String(v.text ?? '').trim();
    if ('result' in v) return String(v.result ?? '').trim();
    if ('richText' in v && Array.isArray(v.richText)) {
      return v.richText.map((t) => String((t as { text?: string }).text ?? '')).join('').trim();
    }
    if ('hyperlink' in v) return String(v.text ?? v.hyperlink ?? '').trim();
    return '';
  }
  return String(value).trim();
}

/**
 * Đọc số tiền từ nhiều cách viết khác nhau, trả về số đồng (làm tròn).
 *
 *   "64,613,979,546"  → 64613979546   (dấu phẩy ngăn hàng nghìn)
 *   "64.613.979.546"  → 64613979546   (dấu chấm ngăn hàng nghìn)
 *   "1500000.00"      → 1500000       (dấu chấm thập phân)
 *   "1.234,56"        → 1235          (kiểu Việt Nam, làm tròn)
 */
function parseMoney(s: string): number {
  let t = (s || '').replace(/[^\d.,-]/g, '').trim();
  if (!t) return 0;

  const negative = t.startsWith('-');
  t = t.replace(/-/g, '');

  const lastDot = t.lastIndexOf('.');
  const lastComma = t.lastIndexOf(',');

  let decimalSep = '';
  if (lastDot >= 0 && lastComma >= 0) {
    // Có cả hai: dấu xuất hiện sau cùng là dấu thập phân
    decimalSep = lastDot > lastComma ? '.' : ',';
  } else if (lastDot >= 0 || lastComma >= 0) {
    const sep = lastDot >= 0 ? '.' : ',';
    const count = t.split(sep).length - 1;
    const tail = t.slice(t.lastIndexOf(sep) + 1);
    // Xuất hiện nhiều lần, hoặc đúng 3 chữ số phía sau → ngăn hàng nghìn
    decimalSep = count === 1 && tail.length > 0 && tail.length !== 3 ? sep : '';
  }

  let normalized: string;
  if (decimalSep) {
    const other = decimalSep === '.' ? ',' : '.';
    normalized = t.split(other).join('');
    const i = normalized.lastIndexOf(decimalSep);
    normalized = normalized.slice(0, i).replace(/[.,]/g, '') + '.' + normalized.slice(i + 1);
  } else {
    normalized = t.replace(/[.,]/g, '');
  }

  const value = Number(normalized);
  if (!Number.isFinite(value)) return 0;
  return Math.round(negative ? -value : value);
}

/**
 * Excel hay cắt mất số 0 ở đầu mã số thuế / CCCD. Bù lại cho đủ độ dài chuẩn:
 * MST 10 hoặc 13 số, CMND 9 số, CCCD 12 số.
 */
function padTaxId(raw: string): string {
  const digits = digitsOnly(raw);
  // CCCD 12 số luôn bắt đầu bằng 0; 12 số không bắt đầu bằng 0 là MST chi nhánh bị mất số 0
  if (digits.length === 12) return digits.startsWith('0') ? digits : '0' + digits;
  if (digits.length === 11) return '0' + digits;
  return padCode(digits, [10]);
}

/**
 * Bù số 0 ở đầu theo các độ dài cho trước.
 */
function padCode(raw: string, lengths: number[]): string {
  const digits = digitsOnly(raw);
  if (!digits) return '';
  for (const len of lengths) {
    if (digits.length === len - 1) return '0' + digits;
  }
  return digits;
}

function parseNumber(s: string): number {
  const digits = digitsOnly(s);
  return digits ? Number(digits) : 0;
}

/** dd/mm/yyyy | yyyy-mm-dd | dd-mm-yyyy → yyyy-mm-dd */
function parseDate(s: string): string | null {
  const t = (s || '').trim();
  if (!t) return null;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  const dmy = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/.exec(t);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  return null;
}

/** Dò cột theo tiêu đề (không dấu, không phân biệt hoa thường) */
function detectMapping(dataset: Dataset, headerRow: string[]): Record<string, number> {
  const spec = SPECS[dataset];
  const normalized = headerRow.map((h) => normalize(h));
  const mapping: Record<string, number> = {};
  for (const field of spec.fields) {
    let idx = normalized.findIndex((h) => h && field.aliases.includes(h));
    if (idx < 0) {
      idx = normalized.findIndex((h) => h && field.aliases.some((a) => h.includes(a)));
    }
    if (idx >= 0) mapping[field.key] = idx;
  }
  return mapping;
}

/** Đọc & kiểm tra file, trả về dữ liệu đã map sẵn để xem trước */
export async function parseImportFile(
  dataset: Dataset,
  filename: string,
  buffer: Buffer,
  options: { defaultPeriod?: string } = {},
): Promise<ParsedImport> {
  const spec = SPECS[dataset];
  const matrix = await readTable(filename, buffer);
  if (!matrix.length) {
    throw new Error('File không có dữ liệu.');
  }
  const headers = matrix[0];
  const mapping = detectMapping(dataset, headers);
  // File không có cột Kỳ thì dùng kỳ do người nhập chọn cho toàn bộ file
  const defaultPeriod = (options.defaultPeriod ?? '').trim().slice(0, 30);
  const missingColumns = spec.fields
    .filter((f) => f.required && mapping[f.key] === undefined && !(f.key === 'period' && defaultPeriod))
    .map((f) => f.label);
  let periodFilled = false;

  const errors: string[] = [];
  const rows: Record<string, unknown>[] = [];

  if (!missingColumns.length) {
    for (let i = 1; i < matrix.length; i += 1) {
      const raw = matrix[i];
      const rec: Record<string, unknown> = {};
      let rowOk = true;
      for (const field of spec.fields) {
        const idx = mapping[field.key];
        let cell = idx === undefined ? '' : String(raw[idx] ?? '').trim();
        if (field.key === 'period' && !cell && defaultPeriod) {
          cell = defaultPeriod;
          periodFilled = true;
        }
        if (field.required && !cell) {
          rowOk = false;
          if (errors.length < 20) errors.push(`Dòng ${i + 1}: thiếu "${field.label}"`);
          break;
        }
        if (field.type === 'money') rec[field.key] = parseMoney(cell);
        else if (field.type === 'number') rec[field.key] = parseNumber(cell);
        else if (field.type === 'date') rec[field.key] = parseDate(cell);
        else rec[field.key] = cell || null;
      }
      if (!rowOk) continue;

      // cột tìm kiếm không dấu — giống hàm normalize() của giao diện
      if (dataset === 'tax') {
        const rawMst = String(rec.mst ?? '');
        rec.mst = padTaxId(rawMst);
        // MST (10/13 số) hoặc CCCD (12 số); dòng như "KHONG CO MST" không thể tra cứu theo MST
        if (rec.mst !== '' && !TAX_ID_PATTERN.test(rec.mst as string)) {
          if (errors.length < 20) errors.push(`Dòng ${i + 1}: mã số thuế "${rawMst}" không hợp lệ (cần MST 10/13 số hoặc CCCD 12 số)`);
          continue;
        }
        if (rec.mst === '') {
          if (errors.length < 20) errors.push(`Dòng ${i + 1}: mã số thuế "${rawMst}" không có chữ số nào, đã bỏ qua`);
          continue;
        }
        rec.search_text = normalize(`${rec.name ?? ''} ${rec.mst ?? ''}`);
        // Không có cột Nguồn thì để trống, web tự dùng tên cơ quan trong phần thiết lập
        if (!rec.source) rec.source = null;
      } else if (dataset === 'bhxh') {
        // Thiếu hoặc sai MST vẫn lưu, nhưng web không hiển thị dòng đó
        const mst = padTaxId(String(rec.mst ?? ''));
        rec.mst = TAX_ID_PATTERN.test(mst) ? mst : null;
        rec.search_text = normalize(String(rec.name ?? ''));
      } else {
        const companyMst = padTaxId(String(rec.company_mst ?? ''));
        rec.company_mst = /^(\d{10}|\d{13})$/.test(companyMst) ? companyMst : null;
        if (rec.id_number) rec.id_number = padCode(String(rec.id_number), [9, 12]);
        rec.search_text = normalize(`${rec.full_name ?? ''} ${rec.id_number ?? ''}`);
      }
      rows.push(rec);
    }
  }

  // Bảng nợ thuế có ràng buộc duy nhất (mst, period): hai dòng trùng trong cùng
  // một file sẽ làm hỏng cả lệnh ghi, nên lọc trước, giữ dòng xuất hiện sau cùng.
  let duplicatesRemoved = 0;
  let finalRows = rows;
  if (dataset === 'tax') {
    const byKey = new Map<string, Record<string, unknown>>();
    for (const r of rows) {
      const key = `${r.mst ?? ''}|${r.period ?? ''}`;
      if (byKey.has(key)) duplicatesRemoved += 1;
      byKey.set(key, r);
    }
    finalRows = [...byKey.values()];
  }

  const usedIndexes = new Set(Object.values(mapping));
  const ignoredColumns = headers.filter((h, i) => h.trim() !== '' && !usedIndexes.has(i));

  return {
    dataset,
    headers,
    mapping,
    ignoredColumns,
    defaultPeriodApplied: periodFilled ? defaultPeriod : null,
    rows: finalRows,
    preview: finalRows.slice(0, 10),
    errors,
    missingColumns,
    duplicatesRemoved,
    totalRows: Math.max(matrix.length - 1, 0),
  };
}

/** Các cột dùng để coi hai dòng là trùng nhau khi nhập thêm (không xoá dữ liệu cũ) */
const DUPLICATE_COLUMNS = {
  bhxh: ['mst', 'search_text', 'address', 'agency', 'amount', 'workers', 'months', 'period'],
  xuatcanh: ['company_mst', 'search_text', 'birth_year', 'reason', 'effective_from'],
} as const;

const rowKey = (row: Record<string, unknown>, columns: readonly string[]) =>
  JSON.stringify(columns.map((c) => String(row[c] ?? '').trim()));

/**
 * Bỏ những dòng đã có trong database (và dòng lặp ngay trong file).
 * Bảng nợ thuế không cần: database tự ghi đè theo (mã số thuế, kỳ).
 */
async function dropExisting(dataset: 'bhxh' | 'xuatcanh', rows: Record<string, unknown>[]) {
  const sb = supabaseAdmin()!;
  const columns = DUPLICATE_COLUMNS[dataset];
  const seen = new Set<string>();
  const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await sb
      .from(SPECS[dataset].table())
      .select(columns.join(','))
      .order('id')
      .range(from, from + size - 1);
    if (error) throw new Error('Không đọc được dữ liệu cũ để lọc trùng: ' + error.message);
    for (const row of (data ?? []) as unknown as Record<string, unknown>[]) seen.add(rowKey(row, columns));
    if (!data || data.length < size) break;
  }
  return rows.filter((row) => {
    const key = rowKey(row, columns);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Ghi dữ liệu đã kiểm tra vào Supabase, theo lô 500 dòng */
export async function commitImport(
  dataset: Dataset,
  rows: Record<string, unknown>[],
  meta: { filename: string; createdBy?: string; replace?: boolean },
): Promise<{ inserted: number; duplicates: number; batch: ImportBatch | null }> {
  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY nên không thể ghi dữ liệu.');
  const table = SPECS[dataset].table();

  // Nhập thêm: chỉ ghi những dòng chưa có. Khi thay thế toàn bộ thì dữ liệu cũ sẽ bị xoá nên không lọc.
  const fresh = !meta.replace && dataset !== 'tax' ? await dropExisting(dataset, rows) : rows;
  const duplicates = rows.length - fresh.length;

  // 1. Ghi bản ghi lịch sử TRƯỚC để lấy mốc thời gian do chính database sinh ra.
  //    Mốc này dùng để phân biệt dữ liệu của lần nhập này với dữ liệu cũ.
  const { data: batchRow, error: batchError } = await sb
    .from(TABLES.importBatches)
    .insert({
      dataset,
      filename: meta.filename,
      rows_total: rows.length,
      rows_inserted: 0,
      note: 'Đang ghi...',
      created_by: meta.createdBy ?? null,
    })
    .select('id,dataset,filename,rows_total,rows_inserted,note,created_by,created_at')
    .single();
  if (batchError || !batchRow) {
    throw new Error('Không ghi được lịch sử nhập: ' + (batchError?.message ?? 'lỗi không rõ'));
  }
  const stamp = batchRow.created_at as string;

  // 2. Ghi dữ liệu mới. Mọi dòng đều mang created_at = mốc trên, kể cả dòng
  //    được cập nhật đè, nhờ đó bước xoá ở dưới không đụng vào dữ liệu vừa ghi.
  const stamped = fresh.map((r) => ({ ...r, created_at: stamp }));
  let inserted = 0;
  const size = 500;
  try {
    for (let i = 0; i < stamped.length; i += size) {
      const chunk = stamped.slice(i, i + size);
      const { error, count } =
        dataset === 'tax'
          ? await sb.from(table).upsert(chunk, { onConflict: 'mst,period', count: 'exact' })
          : await sb.from(table).insert(chunk, { count: 'exact' });
      if (error) {
        throw new Error(`Lỗi khi ghi dòng ${i + 1}–${i + chunk.length}: ${error.message}`);
      }
      inserted += count ?? chunk.length;
    }
  } catch (e) {
    // Dữ liệu cũ chưa bị đụng tới vì bước xoá nằm sau. Ghi lại tình trạng dở dang.
    await sb
      .from(TABLES.importBatches)
      .update({
        rows_inserted: inserted,
        note: `Ghi dở dang rồi gặp lỗi (${inserted}/${fresh.length} dòng). Dữ liệu cũ vẫn còn nguyên.`,
      })
      .eq('id', batchRow.id);
    throw e;
  }

  // 3. Ghi xong toàn bộ mới xoá dữ liệu của các kỳ trước.
  let deleted = false;
  if (meta.replace) {
    const { error } = await sb.from(table).delete().lt('created_at', stamp);
    if (error) {
      await sb
        .from(TABLES.importBatches)
        .update({
          rows_inserted: inserted,
          note: 'Đã ghi xong dữ liệu mới nhưng chưa xoá được dữ liệu cũ: ' + error.message,
        })
        .eq('id', batchRow.id);
      throw new Error(
        'Đã ghi xong ' + inserted + ' dòng mới nhưng không xoá được dữ liệu cũ: ' + error.message,
      );
    }
    deleted = true;
  }

  // 4. Cập nhật lịch sử cho đúng kết quả cuối cùng.
  const note = deleted
    ? 'Thay thế toàn bộ dữ liệu cũ'
    : 'Thêm vào dữ liệu hiện có' + (duplicates ? `, bỏ qua ${duplicates} dòng đã có` : '');
  const { data: finalBatch } = await sb
    .from(TABLES.importBatches)
    .update({ rows_inserted: inserted, note })
    .eq('id', batchRow.id)
    .select('id,dataset,filename,rows_total,rows_inserted,note,created_by,created_at')
    .maybeSingle();

  return { inserted, duplicates, batch: (finalBatch as ImportBatch) ?? (batchRow as ImportBatch) };
}

export async function listImportBatches(limit = 20): Promise<ImportBatch[]> {
  const sb = supabaseAdmin();
  if (!sb) return [];
  const { data, error } = await sb
    .from(TABLES.importBatches)
    .select('id,dataset,filename,rows_total,rows_inserted,note,created_by,created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as ImportBatch[];
}

export const DATASET_LABELS: Record<Dataset, string> = {
  tax: 'Nợ thuế',
  bhxh: 'Nợ BHXH',
  xuatcanh: 'Cấm xuất cảnh',
};

export function datasetColumns(dataset: Dataset): string[] {
  return SPECS[dataset].fields.map((f) => f.label);
}
