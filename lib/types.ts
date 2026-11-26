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
  date: string;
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
