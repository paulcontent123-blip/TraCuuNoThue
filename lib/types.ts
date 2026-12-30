/** Kiểu dữ liệu dùng chung cho toàn bộ ứng dụng tracuu */

export type TaxDebt = {
  id: number | string;
  mst: string;
  name: string;
  addr: string;
  amount: number;
  period: string;
  src: string;
};

export type BhxhDebt = {
  id: number | string;
  mst: string;
  name: string;
  addr: string;
  amount: number;
  workers: number;
  months: number;
  quanly: string;
  period: string;
};

export type ExitBan = {
  id: number | string;
  name: string;
  year: string;
  cmnd: string;
  reason: string;
  authority: string;
  effective: string;
};

export type ArticleCategory = 'thue' | 'bhxh' | 'xuatcanh' | 'phapluat';

export type Article = {
  id: number | string;
  cat: ArticleCategory;
  tag: string;
  title: string;
  /** Ngày hiển thị dd/mm/yyyy */
  date: string;
  /** Ngày đăng dạng yyyy-mm-dd, dùng cho ô chọn ngày khi sửa bài */
  publishedAt: string;
  excerpt: string;
  body: string;
};

export type LeadSource = 'home' | 'consult' | 'partner';

export type Lead = {
  id: number | string;
  source: LeadSource;
  name: string;
  phone: string;
  email: string | null;
  company: string | null;
  need: string | null;
  message: string | null;
  status: 'new' | 'read' | 'done';
  created_at: string;
};

export type AdminRole = 'admin' | 'editor';

export type AdminAccount = {
  id: number | string;
  username: string;
  role: AdminRole;
  label: string;
  is_active: boolean;
  created_at: string;
};

export type SessionUser = {
  id: string;
  username: string;
  role: AdminRole;
  label: string;
};

export type Dataset = 'tax' | 'bhxh' | 'xuatcanh';

export type ImportBatch = {
  id: number | string;
  dataset: Dataset;
  filename: string;
  rows_total: number;
  rows_inserted: number;
  note: string | null;
  created_by: string | null;
  created_at: string;
};

export type Paged<T> = {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
};

// ───────────── Nội dung website do quản trị viên quản lý ─────────────

export type Accent = 'blue' | 'teal' | 'amber';

export type DetailCard = { heading: string; items: string[] };

export type Benefit = { icon: string; title: string; desc: string };

/** Một nhóm dịch vụ trong trang Hỗ trợ (và khối "Hỗ trợ giải quyết" ở trang chủ) */
export type AdminService = {
  id: number;
  code: string;
  title: string;
  home_title: string;
  summary: string;
  description: string;
  badge_label: string;
  accent: Accent;
  home_bullets: string[];
  detail_cards: DetailCard[];
  price_note: string;
  sort_order: number;
  is_active: boolean;
};

/** Một mô hình hợp tác trong trang Hợp tác */
export type AdminModel = {
  id: number;
  code: string;
  icon: string;
  label: string;
  title: string;
  home_desc: string;
  description: string;
  benefits: Benefit[];
  fit_note: string;
  cta_label: string;
  form_value: string;
  accent: Accent;
  sort_order: number;
  is_active: boolean;
};

/** Một đối tác trong dải logo chạy ở trang chủ */
export type AdminPartner = {
  id: number;
  name: string;
  sort_order: number;
  is_active: boolean;
};
