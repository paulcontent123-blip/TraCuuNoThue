import 'server-only';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { TABLES } from '@/lib/supabase/env';
import type {
  Accent,
  AdminModel,
  AdminPartner,
  AdminService,
  Benefit,
  DetailCard,
} from '@/lib/types';

/**
 * Quản lý nội dung website từ panel quản trị: dịch vụ hỗ trợ, mô hình hợp tác,
 * đối tác và các lựa chọn trong form. Chỉ dùng phía server (service_role).
 */

function db() {
  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY nên không thể quản lý nội dung.');
  return sb;
}

// ───────────────────────── làm sạch dữ liệu từ trình duyệt ─────────────────────────

const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function strList(v: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => str(x, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function accentOf(v: unknown): Accent {
  return v === 'teal' || v === 'amber' ? v : 'blue';
}

function cleanCards(v: unknown): DetailCard[] {
  if (!Array.isArray(v)) return [];
  return v
    .slice(0, 8)
    .map((c) => {
      const card = (c ?? {}) as Record<string, unknown>;
      return { heading: str(card.heading, 120), items: strList(card.items, 20, 300) };
    })
    .filter((c) => c.heading || c.items.length);
}

function cleanBenefits(v: unknown): Benefit[] {
  if (!Array.isArray(v)) return [];
  return v
    .slice(0, 12)
    .map((b) => {
      const item = (b ?? {}) as Record<string, unknown>;
      return { icon: str(item.icon, 8), title: str(item.title, 120), desc: str(item.desc, 400) };
    })
    .filter((b) => b.title);
}

// ───────────────────────── thao tác chung cho bảng có thứ tự ─────────────────────────

type OrderedTable = 'services' | 'partnershipModels' | 'partners';

async function nextSort(table: OrderedTable): Promise<number> {
  const { data, error } = await db()
    .from(TABLES[table])
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1);
  if (error) throw new Error('Không đọc được thứ tự: ' + error.message);
  return Number(data?.[0]?.sort_order ?? 0) + 1;
}

/** Mã định danh tiếp theo: sv4, hop5... (dùng làm anchor #sv4 trên trang) */
async function nextCode(table: 'services' | 'partnershipModels', prefix: string): Promise<string> {
  const { data, error } = await db().from(TABLES[table]).select('code');
  if (error) throw new Error('Không đọc được mã: ' + error.message);
  let max = 0;
  for (const row of data ?? []) {
    const m = new RegExp('^' + prefix + '(\\d+)$').exec(String(row.code ?? ''));
    if (m) max = Math.max(max, Number(m[1]));
  }
  return prefix + (max + 1);
}

/** Đổi chỗ một dòng với dòng kề trên/dưới, đánh lại thứ tự 1..n cho liền mạch */
export async function moveRow(table: OrderedTable, id: number, direction: 'up' | 'down'): Promise<void> {
  const sb = db();
  const { data, error } = await sb
    .from(TABLES[table])
    .select('id')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  if (error) throw new Error('Không đọc được danh sách: ' + error.message);

  const ids = (data ?? []).map((r) => Number(r.id));
  const from = ids.indexOf(id);
  if (from < 0) throw new Error('Không tìm thấy mục cần di chuyển.');
  const to = direction === 'up' ? from - 1 : from + 1;
  if (to < 0 || to >= ids.length) return; // đã ở đầu/cuối, không có gì để đổi

  [ids[from], ids[to]] = [ids[to], ids[from]];
  const results = await Promise.all(
    ids.map((rowId, index) => sb.from(TABLES[table]).update({ sort_order: index + 1 }).eq('id', rowId)),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error('Không đổi được thứ tự: ' + failed.error.message);
}

export async function setRowActive(table: OrderedTable, id: number, isActive: boolean): Promise<void> {
  const { error } = await db().from(TABLES[table]).update({ is_active: isActive }).eq('id', id);
  if (error) throw new Error('Không cập nhật được trạng thái: ' + error.message);
}

export async function deleteRow(table: OrderedTable, id: number): Promise<void> {
  const { error } = await db().from(TABLES[table]).delete().eq('id', id);
  if (error) throw new Error('Không xoá được: ' + error.message);
}

// ───────────────────────── dịch vụ hỗ trợ ─────────────────────────

const SERVICE_COLS =
  'id,code,title,home_title,summary,description,badge_label,accent,home_bullets,detail_cards,price_note,sort_order,is_active';

function toService(r: Record<string, unknown>): AdminService {
  return {
    id: Number(r.id),
    code: String(r.code ?? ''),
    title: String(r.title ?? ''),
    home_title: String(r.home_title ?? ''),
    summary: String(r.summary ?? ''),
    description: String(r.description ?? ''),
    badge_label: String(r.badge_label ?? ''),
    accent: accentOf(r.accent),
    home_bullets: Array.isArray(r.home_bullets) ? (r.home_bullets as string[]) : [],
    detail_cards: Array.isArray(r.detail_cards) ? (r.detail_cards as DetailCard[]) : [],
    price_note: String(r.price_note ?? ''),
    sort_order: Number(r.sort_order ?? 0),
    is_active: r.is_active !== false,
  };
}

function cleanService(input: Record<string, unknown>) {
  const title = str(input.title, 200);
  if (!title) throw new Error('Vui lòng nhập tiêu đề dịch vụ.');
  return {
    title,
    // Để trống thì trang chủ tự dùng tiêu đề chính, nên đổi tiêu đề không bị lệch
    home_title: str(input.home_title, 200),
    summary: str(input.summary, 600),
    description: str(input.description, 1500),
    badge_label: str(input.badge_label, 60),
    accent: accentOf(input.accent),
    home_bullets: strList(input.home_bullets, 12, 200),
    detail_cards: cleanCards(input.detail_cards),
    price_note: str(input.price_note, 400),
  };
}

export async function listServices(): Promise<AdminService[]> {
  const { data, error } = await db()
    .from(TABLES.services)
    .select(SERVICE_COLS)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  if (error) throw new Error('Không tải được dịch vụ: ' + error.message);
  return (data ?? []).map(toService);
}

export async function createService(input: Record<string, unknown>): Promise<AdminService> {
  const clean = cleanService(input);
  const [code, sort_order] = await Promise.all([nextCode('services', 'sv'), nextSort('services')]);
  const { data, error } = await db()
    .from(TABLES.services)
    .insert({ ...clean, code, number: String(sort_order).padStart(2, '0'), sort_order, is_active: true })
    .select(SERVICE_COLS)
    .single();
  if (error) throw new Error('Không thêm được dịch vụ: ' + error.message);
  return toService(data);
}

export async function updateService(id: number, input: Record<string, unknown>): Promise<AdminService> {
  const clean = cleanService(input);
  const { data, error } = await db()
    .from(TABLES.services)
    .update(clean)
    .eq('id', id)
    .select(SERVICE_COLS)
    .single();
  if (error) throw new Error('Không lưu được dịch vụ: ' + error.message);
  return toService(data);
}

// ───────────────────────── mô hình hợp tác ─────────────────────────

const MODEL_COLS =
  'id,code,icon,label,title,home_desc,description,benefits,fit_note,cta_label,form_value,accent,sort_order,is_active';

function toModel(r: Record<string, unknown>): AdminModel {
  return {
    id: Number(r.id),
    code: String(r.code ?? ''),
    icon: String(r.icon ?? ''),
    label: String(r.label ?? ''),
    title: String(r.title ?? ''),
    home_desc: String(r.home_desc ?? ''),
    description: String(r.description ?? ''),
    benefits: Array.isArray(r.benefits) ? (r.benefits as Benefit[]) : [],
    fit_note: String(r.fit_note ?? ''),
    cta_label: String(r.cta_label ?? ''),
    form_value: String(r.form_value ?? ''),
    accent: accentOf(r.accent),
    sort_order: Number(r.sort_order ?? 0),
    is_active: r.is_active !== false,
  };
}

function cleanModel(input: Record<string, unknown>) {
  const title = str(input.title, 200);
  if (!title) throw new Error('Vui lòng nhập tiêu đề mô hình hợp tác.');
  return {
    icon: str(input.icon, 8),
    label: str(input.label, 100),
    title,
    home_desc: str(input.home_desc, 400),
    description: str(input.description, 1000),
    benefits: cleanBenefits(input.benefits),
    fit_note: str(input.fit_note, 300),
    cta_label: str(input.cta_label, 60),
    form_value: str(input.form_value, 200),
    accent: accentOf(input.accent),
  };
}

export async function listModels(): Promise<AdminModel[]> {
  const { data, error } = await db()
    .from(TABLES.partnershipModels)
    .select(MODEL_COLS)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  if (error) throw new Error('Không tải được mô hình hợp tác: ' + error.message);
  return (data ?? []).map(toModel);
}

export async function createModel(input: Record<string, unknown>): Promise<AdminModel> {
  const clean = cleanModel(input);
  const [code, sort_order] = await Promise.all([nextCode('partnershipModels', 'hop'), nextSort('partnershipModels')]);
  const { data, error } = await db()
    .from(TABLES.partnershipModels)
    .insert({ ...clean, code, sort_order, is_active: true })
    .select(MODEL_COLS)
    .single();
  if (error) throw new Error('Không thêm được mô hình hợp tác: ' + error.message);
  return toModel(data);
}

export async function updateModel(id: number, input: Record<string, unknown>): Promise<AdminModel> {
  const clean = cleanModel(input);
  const { data, error } = await db()
    .from(TABLES.partnershipModels)
    .update(clean)
    .eq('id', id)
    .select(MODEL_COLS)
    .single();
  if (error) throw new Error('Không lưu được mô hình hợp tác: ' + error.message);
  return toModel(data);
}

// ───────────────────────── đối tác (dải logo trang chủ) ─────────────────────────

export async function listPartners(): Promise<AdminPartner[]> {
  const { data, error } = await db()
    .from(TABLES.partners)
    .select('id,name,sort_order,is_active')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  if (error) throw new Error('Không tải được đối tác: ' + error.message);
  return (data ?? []).map((r) => ({
    id: Number(r.id),
    name: String(r.name ?? ''),
    sort_order: Number(r.sort_order ?? 0),
    is_active: r.is_active !== false,
  }));
}

export async function createPartner(name: string): Promise<void> {
  const clean = str(name, 120);
  if (!clean) throw new Error('Vui lòng nhập tên đối tác.');
  const sort_order = await nextSort('partners');
  const { error } = await db().from(TABLES.partners).insert({ name: clean, sort_order, is_active: true });
  if (error) {
    if (error.code === '23505') throw new Error('Đối tác này đã có trong danh sách.');
    throw new Error('Không thêm được đối tác: ' + error.message);
  }
}

export async function renamePartner(id: number, name: string): Promise<void> {
  const clean = str(name, 120);
  if (!clean) throw new Error('Tên đối tác không được để trống.');
  const { error } = await db().from(TABLES.partners).update({ name: clean }).eq('id', id);
  if (error) {
    if (error.code === '23505') throw new Error('Đã có đối tác trùng tên này.');
    throw new Error('Không đổi được tên: ' + error.message);
  }
}

// ───────────────────────── lựa chọn trong các form ─────────────────────────

/** Chỉ cho sửa các khoá dạng danh sách chuỗi; thiết lập khác vẫn chỉnh trong Supabase */
export const LIST_SETTING_KEYS = ['need_options', 'partner_form_options'] as const;
export type ListSettingKey = (typeof LIST_SETTING_KEYS)[number];

export async function getListSettings(): Promise<Record<ListSettingKey, string[]>> {
  const { data, error } = await db()
    .from(TABLES.settings)
    .select('key,value')
    .in('key', [...LIST_SETTING_KEYS]);
  if (error) throw new Error('Không tải được lựa chọn trong form: ' + error.message);
  const out: Record<ListSettingKey, string[]> = { need_options: [], partner_form_options: [] };
  for (const row of data ?? []) {
    if (Array.isArray(row.value)) out[row.key as ListSettingKey] = (row.value as unknown[]).map(String);
  }
  return out;
}

export async function setListSetting(key: string, value: unknown): Promise<string[]> {
  if (!(LIST_SETTING_KEYS as readonly string[]).includes(key)) {
    throw new Error('Thiết lập này không được phép sửa từ panel.');
  }
  const list = strList(value, 20, 120);
  if (!list.length) throw new Error('Cần ít nhất một lựa chọn.');
  const { error } = await db()
    .from(TABLES.settings)
    .upsert({ key, value: list, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  if (error) throw new Error('Không lưu được lựa chọn: ' + error.message);
  return list;
}
