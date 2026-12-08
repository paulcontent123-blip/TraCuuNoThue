import 'server-only';
import { normalize } from '@/lib/format';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { TABLES } from '@/lib/supabase/env';
import { NOTICE_LABELS, type BhxhRow, type CustomsNotice } from './types';

function client() {
  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY nên không thể ghi dữ liệu.');
  return sb;
}

async function logBatch(dataset: string, filename: string, total: number, inserted: number, note: string, createdBy: string) {
  await client()
    .from(TABLES.importBatches)
    .insert({ dataset, filename, rows_total: total, rows_inserted: inserted, note, created_by: createdBy });
}

/** Số thông báo đã có trong dữ liệu tra cứu (lưu trong phần lý do dưới dạng "TB số ...") */
export async function importedNoticeNumbers(): Promise<Set<string>> {
  const sb = client();
  const found = new Set<string>();
  for (let from = 0; from < 20_000; from += 1000) {
    const { data, error } = await sb.from(TABLES.exitBans).select('reason').order('id').range(from, from + 999);
    if (error) throw new Error('Lỗi đọc dữ liệu xuất cảnh: ' + error.message);
    for (const row of data ?? []) {
      const m = /TB số ([^\s·]+)/.exec(String(row.reason ?? ''));
      if (m) found.add(m[1]);
    }
    if (!data || data.length < 1000) break;
  }
  return found;
}

/**
 * Ghi các thông báo đã chọn:
 *  - Tạm hoãn / gia hạn: thêm vào danh sách, thay cho bản cũ của cùng người.
 *  - Huỷ bỏ: gỡ người đó khỏi danh sách.
 * Một "người" được nhận diện bằng họ tên + mã số thuế (hoặc cơ quan ban hành nếu không có MST).
 */
export async function commitCustoms(notices: CustomsNotice[], createdBy: string) {
  const sb = client();
  let inserted = 0;
  let removed = 0;
  // Cũ trước, mới sau để thông báo mới nhất là kết quả cuối cùng
  const ordered = [...notices].sort((a, b) => a.date.localeCompare(b.date));

  for (const n of ordered) {
    const name = n.name.trim();
    if (!name || (n.kind !== 'hoan' && n.kind !== 'giahan' && n.kind !== 'huy')) continue;

    let remove = sb.from(TABLES.exitBans).delete({ count: 'exact' }).eq('full_name', name);
    remove = n.mst ? remove.like('reason', `%MST ${n.mst}%`) : remove.eq('authority', n.agency);
    const { error: removeError, count } = await remove;
    if (removeError) throw new Error(`Lỗi khi cập nhật "${name}": ${removeError.message}`);

    if (n.kind === 'huy') {
      removed += count ?? 0;
      continue;
    }

    const reason = [
      `${NOTICE_LABELS[n.kind]} xuất cảnh do nợ thuế`,
      n.company ? `${n.company}${n.mst ? ` (MST ${n.mst})` : ''}` : n.mst ? `MST ${n.mst}` : '',
      n.amount > 0 ? `Nợ ${n.amount.toLocaleString('vi-VN')} đồng` : '',
      `TB số ${n.number.replace(/\s+/g, '')}`,
    ]
      .filter(Boolean)
      .join(' · ');

    const { error } = await sb.from(TABLES.exitBans).insert({
      full_name: name,
      birth_year: n.birthYear || null,
      id_number: null,
      reason,
      authority: n.agency,
      effective_from: n.effectiveFrom || n.date || null,
      search_text: normalize(`${name} ${n.mst}`),
    });
    if (error) throw new Error(`Lỗi khi ghi "${name}": ${error.message}`);
    inserted += 1;
  }

  await logBatch('xuatcanh', 'Cổng Hải quan', notices.length, inserted, `Lấy tự động: thêm ${inserted}, gỡ ${removed}`, createdBy);
  return { inserted, removed };
}

export type BhxhCommit = {
  rows: BhxhRow[];
  period: string;
  /** Mốc thời gian của đợt ghi, do phần đầu tiên tạo ra; các phần sau gửi lại */
  stamp?: string;
  /** Phần cuối cùng của đợt */
  last: boolean;
  /** Xoá toàn bộ dữ liệu BHXH có trước đợt này */
  replace: boolean;
  totalRows: number;
};

/** Ghi danh sách BHXH theo từng phần; chỉ xoá dữ liệu cũ sau khi phần cuối đã ghi xong */
export async function commitBhxhChunk(input: BhxhCommit, createdBy: string) {
  const sb = client();
  const stamp = input.stamp || new Date().toISOString();
  const rows = input.rows
    .filter((r) => r.name)
    .map((r) => ({
      name: String(r.name).slice(0, 300),
      address: r.address ? String(r.address).slice(0, 500) : null,
      amount: Math.round(Number(r.amount) || 0),
      workers: Math.round(Number(r.workers) || 0),
      months: Math.round(Number(r.months) || 0),
      agency: r.agency || null,
      period: input.period,
      search_text: normalize(String(r.name)),
      created_at: stamp,
    }));
  if (rows.length) {
    const { error } = await sb.from(TABLES.bhxhDebts).insert(rows);
    if (error) throw new Error('Lỗi khi ghi dữ liệu BHXH: ' + error.message);
  }
  if (input.last) {
    if (input.replace) {
      const { error } = await sb.from(TABLES.bhxhDebts).delete().lt('created_at', stamp);
      if (error) throw new Error('Đã ghi dữ liệu mới nhưng không xoá được dữ liệu cũ: ' + error.message);
    }
    await logBatch(
      'bhxh',
      `PDF BHXH TP.HCM · kỳ ${input.period}`,
      input.totalRows,
      input.totalRows,
      input.replace ? 'Thay thế toàn bộ dữ liệu cũ' : 'Thêm vào dữ liệu hiện có',
      createdBy,
    );
  }
  return { stamp, inserted: rows.length };
}
