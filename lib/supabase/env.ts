/** Biến môi trường & tên bảng Supabase (cho phép override nếu DB dùng tên khác) */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

/** Có đủ URL + anon key để đọc dữ liệu công khai */
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
/** Có service role key để ghi dữ liệu (chỉ dùng phía server) */
export const hasSupabaseAdmin = Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);

/**
 * Tên bảng — nếu Supabase sẵn có của bạn đặt tên khác, chỉ cần khai báo
 * biến môi trường tương ứng, không phải sửa code.
 */
export const TABLES = {
  taxDebts: process.env.SUPABASE_TABLE_TAX_DEBTS || 'tax_debts',
  bhxhDebts: process.env.SUPABASE_TABLE_BHXH_DEBTS || 'bhxh_debts',
  exitBans: process.env.SUPABASE_TABLE_EXIT_BANS || 'exit_bans',
  articles: process.env.SUPABASE_TABLE_ARTICLES || 'articles',
  leads: process.env.SUPABASE_TABLE_LEADS || 'leads',
  adminUsers: process.env.SUPABASE_TABLE_ADMIN_USERS || 'admin_users',
  importBatches: process.env.SUPABASE_TABLE_IMPORT_BATCHES || 'import_batches',
  partners: process.env.SUPABASE_TABLE_PARTNERS || 'tc_partners',
  services: process.env.SUPABASE_TABLE_SERVICES || 'tc_services',
  partnershipModels: process.env.SUPABASE_TABLE_PARTNERSHIP_MODELS || 'tc_partnership_models',
  settings: process.env.SUPABASE_TABLE_SETTINGS || 'tc_settings',
  rateLimits: process.env.SUPABASE_TABLE_RATE_LIMITS || 'tc_rate_limits',
  appSubscribers: process.env.SUPABASE_TABLE_APP_SUBSCRIBERS || 'tc_app_subscribers',
} as const;
