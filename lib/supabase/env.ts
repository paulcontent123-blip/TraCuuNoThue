/** Biến môi trường & tên bảng Supabase (cho phép override nếu DB dùng tên khác) */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

/** Có đủ URL + anon key để đọc dữ liệu công khai */
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
/** Có service role key để ghi dữ liệu (chỉ dùng phía server) */
export const hasSupabaseAdmin = Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);

/**
 * Tên bảng của tracuu. TẤT CẢ đều phải bắt đầu bằng `tc_`.
 *
 * Project Supabase này dùng chung với nothue, nơi đã có sẵn các bảng `tax_debts`,
 * `bhxh_debts`, `businesses`, `posts`, `faqs`, `contact_requests`, `users`...
 * tracuu ghi dữ liệu bằng service_role (nhập Excel, xoá dữ liệu cũ, tạo tài khoản),
 * nên nếu lỡ trỏ nhầm vào bảng của nothue thì sẽ làm hỏng dữ liệu của nothue.
 * Vì vậy tên bảng không có tiền tố `tc_` bị từ chối ngay khi khởi động.
 */
const OWN_PREFIX = 'tc_';

function ownTable(envName: string, fallback: string): string {
  const name = (process.env[envName] || fallback).trim();
  if (!name.startsWith(OWN_PREFIX)) {
    throw new Error(
      `${envName}="${name}" không hợp lệ: bảng của tracuu phải bắt đầu bằng "${OWN_PREFIX}". ` +
        'Tên không tiền tố là bảng của nothue và tracuu không được đọc hay ghi vào đó.',
    );
  }
  return name;
}

export const TABLES = {
  taxDebts: ownTable('SUPABASE_TABLE_TAX_DEBTS', 'tc_tax_debts'),
  bhxhDebts: ownTable('SUPABASE_TABLE_BHXH_DEBTS', 'tc_bhxh_debts'),
  exitBans: ownTable('SUPABASE_TABLE_EXIT_BANS', 'tc_exit_bans'),
  articles: ownTable('SUPABASE_TABLE_ARTICLES', 'tc_articles'),
  leads: ownTable('SUPABASE_TABLE_LEADS', 'tc_leads'),
  adminUsers: ownTable('SUPABASE_TABLE_ADMIN_USERS', 'tc_admin_users'),
  importBatches: ownTable('SUPABASE_TABLE_IMPORT_BATCHES', 'tc_import_batches'),
  partners: ownTable('SUPABASE_TABLE_PARTNERS', 'tc_partners'),
  services: ownTable('SUPABASE_TABLE_SERVICES', 'tc_services'),
  partnershipModels: ownTable('SUPABASE_TABLE_PARTNERSHIP_MODELS', 'tc_partnership_models'),
  settings: ownTable('SUPABASE_TABLE_SETTINGS', 'tc_settings'),
  rateLimits: ownTable('SUPABASE_TABLE_RATE_LIMITS', 'tc_rate_limits'),
  appSubscribers: ownTable('SUPABASE_TABLE_APP_SUBSCRIBERS', 'tc_app_subscribers'),
} as const;
