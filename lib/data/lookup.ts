import 'server-only';
import { cache } from 'react';
import { PAGE_SIZE } from '@/lib/config';
import { normalize } from '@/lib/format';
import { supabasePublic } from '@/lib/supabase/server';
import { TABLES } from '@/lib/supabase/env';
import { getDataSources } from '@/lib/data/site';
import type { BhxhDebt, ExitBan, Paged, TaxDebt } from '@/lib/types';

type Query = { q?: string; page?: number; pageSize?: number };

type IlikeBuilder = { ilike: (column: string, pattern: string) => IlikeBuilder };

const NO_DB = 'Chưa cấu hình Supabase (thiếu NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).';

/** Lọc theo từng từ khoá đã chuẩn hoá (AND) trên cột search_text */
function applyTokens<T>(builder: T, q: string): T {
  const tokens = normalize(q).split(' ').filter(Boolean);
  let b = builder as unknown as IlikeBuilder;
  for (const t of tokens) {
    b = b.ilike('search_text', '%' + t + '%');
  }
  return b as unknown as T;
}

function pageRange(page: number, pageSize: number): [number, number] {
  const from = (page - 1) * pageSize;
  return [from, from + pageSize - 1];
}

function formatDmy(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const p = (x: number) => String(x).padStart(2, '0');
  return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
}

// ─────────────────────────── NỢ THUẾ ───────────────────────────
export async function getTaxDebts({ q = '', page = 1, pageSize = PAGE_SIZE }: Query = {}): Promise<Paged<TaxDebt>> {
  const sb = supabasePublic();
  if (!sb) throw new Error(NO_DB);
  const [from, to] = pageRange(page, pageSize);
  let builder = sb
    .from(TABLES.taxDebts)
    .select('id,mst,name,address,amount,period,source', { count: 'exact' })
    .order('amount', { ascending: false })
    .range(from, to);
  if (q) builder = applyTokens(builder, q);
  const { data, count, error } = await builder;
  if (error) throw new Error('Lỗi tra cứu nợ thuế: ' + error.message);
  const sources = await getDataSources();
  const rows: TaxDebt[] = (data ?? []).map((r) => ({
    id: r.id,
    mst: r.mst ?? '',
    name: r.name ?? '',
    addr: r.address ?? '',
    amount: Number(r.amount ?? 0),
    period: r.period ?? '',
    src: r.source ?? sources.tax,
  }));
  return { rows, total: count ?? rows.length, page, pageSize };
}

export async function getTaxDebtById(id: string): Promise<TaxDebt | null> {
  const sb = supabasePublic();
  if (!sb) throw new Error(NO_DB);
  const { data, error } = await sb
    .from(TABLES.taxDebts)
    .select('id,mst,name,address,amount,period,source')
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return null;
  const sources = await getDataSources();
  return {
    id: data.id,
    mst: data.mst ?? '',
    name: data.name ?? '',
    addr: data.address ?? '',
    amount: Number(data.amount ?? 0),
    period: data.period ?? '',
    src: data.source ?? sources.tax,
  };
}

// ─────────────────────────── NỢ BHXH ───────────────────────────
export async function getBhxhDebts({ q = '', page = 1, pageSize = PAGE_SIZE }: Query = {}): Promise<Paged<BhxhDebt>> {
  const sb = supabasePublic();
  if (!sb) throw new Error(NO_DB);
  const [from, to] = pageRange(page, pageSize);
  let builder = sb
    .from(TABLES.bhxhDebts)
    .select('id,name,address,amount,workers,months,agency,period', { count: 'exact' })
    .order('amount', { ascending: false })
    .range(from, to);
  if (q) builder = applyTokens(builder, q);
  const { data, count, error } = await builder;
  if (error) throw new Error('Lỗi tra cứu nợ BHXH: ' + error.message);
  const rows: BhxhDebt[] = (data ?? []).map((r) => ({
    id: r.id,
    name: r.name ?? '',
    addr: r.address ?? '',
    amount: Number(r.amount ?? 0),
    workers: Number(r.workers ?? 0),
    months: Number(r.months ?? 0),
    quanly: r.agency ?? '',
    period: r.period ?? '',
  }));
  return { rows, total: count ?? rows.length, page, pageSize };
}

export async function getBhxhDebtById(id: string): Promise<BhxhDebt | null> {
  const sb = supabasePublic();
  if (!sb) throw new Error(NO_DB);
  const { data, error } = await sb
    .from(TABLES.bhxhDebts)
    .select('id,name,address,amount,workers,months,agency,period')
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return null;
  return {
    id: data.id,
    name: data.name ?? '',
    addr: data.address ?? '',
    amount: Number(data.amount ?? 0),
    workers: Number(data.workers ?? 0),
    months: Number(data.months ?? 0),
    quanly: data.agency ?? '',
    period: data.period ?? '',
  };
}

// ──────────────────── CẤM / TẠM HOÃN XUẤT CẢNH ────────────────────
export async function getExitBans({ q = '', page = 1, pageSize = PAGE_SIZE }: Query = {}): Promise<Paged<ExitBan>> {
  const sb = supabasePublic();
  if (!sb) throw new Error(NO_DB);
  const [from, to] = pageRange(page, pageSize);
  let builder = sb
    .from(TABLES.exitBans)
    .select('id,full_name,birth_year,id_number,reason,authority,effective_from', { count: 'exact' })
    .order('effective_from', { ascending: false })
    .range(from, to);
  if (q) builder = applyTokens(builder, q);
  const { data, count, error } = await builder;
  if (error) throw new Error('Lỗi tra cứu xuất cảnh: ' + error.message);
  const rows: ExitBan[] = (data ?? []).map((r) => ({
    id: r.id,
    name: r.full_name ?? '',
    year: r.birth_year ?? '',
    cmnd: r.id_number ?? '',
    reason: r.reason ?? '',
    authority: r.authority ?? '',
    effective: r.effective_from ? formatDmy(r.effective_from) : '',
  }));
  return { rows, total: count ?? rows.length, page, pageSize };
}

// ───────────────────── ĐỐI CHIẾU CHÉO THUẾ ↔ BHXH ─────────────────────

/** Những từ chỉ loại hình doanh nghiệp, bỏ đi khi so khớp tên */
const LEGAL_FORM_WORDS = new Set([
  'cp',
  'tnhh',
  'cn',
  'cong',
  'ty',
  'cty',
  'tong',
  'mtv',
  'mot',
  'thanh',
  'vien',
  'doanh',
  'nghiep',
  'tu',
  'nhan',
  'htx',
  'hop',
  'tac',
  'xa',
  'tap',
  'doan',
]);

/**
 * Lấy phần tên riêng của doanh nghiệp để so khớp.
 * Thay cho cách cắt cứng 2 từ đầu, hàm này bỏ đúng các từ chỉ loại hình,
 * nên tên ngắn như "FPT Software" vẫn còn nội dung để đối chiếu.
 */
function matchKey(name: string): string {
  const tokens = normalize(name).split(' ').filter(Boolean);
  while (tokens.length > 1 && LEGAL_FORM_WORDS.has(tokens[0])) tokens.shift();
  return tokens.join(' ');
}

/**
 * Kết quả đối chiếu. `checked` cho biết có thực sự tra cứu hay không —
 * giao diện cần phân biệt "đã tra, không thấy" với "không tra được".
 */
export type CrossCheck<T> = { checked: boolean; matches: T[] };

export async function crossCheckBhxh(companyName: string): Promise<CrossCheck<BhxhDebt>> {
  const key = matchKey(companyName);
  if (!key) return { checked: false, matches: [] };
  const { rows } = await getBhxhDebts({ q: key, pageSize: 5 });
  return { checked: true, matches: rows };
}

export async function crossCheckTax(companyName: string): Promise<CrossCheck<TaxDebt>> {
  const key = matchKey(companyName);
  if (!key) return { checked: false, matches: [] };
  const { rows } = await getTaxDebts({ q: key, pageSize: 5 });
  return { checked: true, matches: rows };
}

// ─────────────────────── THỐNG KÊ TRANG CHỦ ───────────────────────
export type HomeStats = {
  taxCount: number;
  bhxhCount: number;
  taxPeriod: string;
  bhxhPeriod: string;
};

export type Periods = { taxPeriod: string; bhxhPeriod: string };

/**
 * Kỳ công bố mới nhất — dùng ở thanh nav và footer của mọi trang.
 * Bọc trong cache() để layout và page dùng chung một lần truy vấn mỗi request,
 * thay vì mỗi nơi tự đếm lại toàn bảng.
 */
export const getLatestPeriods = cache(async (): Promise<Periods> => {
  const sources = await getDataSources();
  const sb = supabasePublic();
  if (!sb) {
    return { taxPeriod: sources.taxPeriodFallback, bhxhPeriod: sources.bhxhPeriodFallback };
  }
  try {
    const [tax, bhxh] = await Promise.all([
      sb.from(TABLES.taxDebts).select('period').order('created_at', { ascending: false }).limit(1).maybeSingle(),
      sb.from(TABLES.bhxhDebts).select('period').order('created_at', { ascending: false }).limit(1).maybeSingle(),
    ]);
    return {
      taxPeriod: tax.data?.period || sources.taxPeriodFallback,
      bhxhPeriod: bhxh.data?.period || sources.bhxhPeriodFallback,
    };
  } catch {
    return { taxPeriod: sources.taxPeriodFallback, bhxhPeriod: sources.bhxhPeriodFallback };
  }
});

export async function getHomeStats(): Promise<HomeStats> {
  const periods = await getLatestPeriods();
  const sb = supabasePublic();
  if (!sb) {
    return { taxCount: 0, bhxhCount: 0, ...periods };
  }
  const [tax, bhxh] = await Promise.all([
    sb.from(TABLES.taxDebts).select('id', { count: 'exact', head: true }),
    sb.from(TABLES.bhxhDebts).select('id', { count: 'exact', head: true }),
  ]);
  return {
    taxCount: tax.count ?? 0,
    bhxhCount: bhxh.count ?? 0,
    ...periods,
  };
}
