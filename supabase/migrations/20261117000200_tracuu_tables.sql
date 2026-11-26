-- ============================================================
-- tracuu — Bộ bảng riêng (tiền tố tc_) dùng chung project Supabase với nothue
--
-- Dùng file này THAY CHO 0001_init.sql khi chạy trên project Supabase đã có
-- sẵn các bảng của nothue (tax_debts, bhxh_debts, businesses, posts...).
-- Toàn bộ bảng cũ được GIỮ NGUYÊN, không đụng tới.
--
-- Cách chạy: Supabase Dashboard → SQL Editor → dán toàn bộ file → Run
-- Sau đó chạy: node scripts/migrate-from-nothue.mjs  (để chuyển dữ liệu sang)
-- ============================================================

create extension if not exists pg_trgm;

-- ---------- 1. Nợ thuế doanh nghiệp ----------
create table if not exists public.tc_tax_debts (
  id          bigserial primary key,
  mst         text not null,
  name        text not null,
  address     text,
  amount      bigint not null default 0,
  period      text not null,
  source      text default 'Cục Thuế TP.HCM',
  search_text text,
  created_at  timestamptz not null default now(),
  unique (mst, period)
);
create index if not exists idx_tc_tax_amount on public.tc_tax_debts (amount desc);
create index if not exists idx_tc_tax_period on public.tc_tax_debts (period);
create index if not exists idx_tc_tax_search on public.tc_tax_debts using gin (search_text gin_trgm_ops);

-- ---------- 2. Nợ BHXH ----------
create table if not exists public.tc_bhxh_debts (
  id          bigserial primary key,
  name        text not null,
  address     text,
  amount      bigint not null default 0,
  workers     integer default 0,
  months      integer default 0,
  agency      text,
  period      text not null,
  search_text text,
  created_at  timestamptz not null default now()
);
create index if not exists idx_tc_bhxh_amount on public.tc_bhxh_debts (amount desc);
create index if not exists idx_tc_bhxh_period on public.tc_bhxh_debts (period);
create index if not exists idx_tc_bhxh_search on public.tc_bhxh_debts using gin (search_text gin_trgm_ops);

-- ---------- 3. Cá nhân bị tạm hoãn / cấm xuất cảnh ----------
create table if not exists public.tc_exit_bans (
  id             bigserial primary key,
  full_name      text not null,
  birth_year     text,
  id_number      text,
  reason         text,
  authority      text,
  effective_from date,
  search_text    text,
  created_at     timestamptz not null default now()
);
create index if not exists idx_tc_exit_date on public.tc_exit_bans (effective_from desc);
create index if not exists idx_tc_exit_search on public.tc_exit_bans using gin (search_text gin_trgm_ops);

-- ---------- 4. Bài viết pháp lý ----------
create table if not exists public.tc_articles (
  id           bigserial primary key,
  category     text not null check (category in ('thue','bhxh','xuatcanh','phapluat')),
  tag          text,
  title        text not null,
  slug         text unique,
  excerpt      text,
  body         text,
  published_at date not null default current_date,
  is_published boolean not null default true,
  created_by   text,
  created_at   timestamptz not null default now()
);
create index if not exists idx_tc_articles_cat on public.tc_articles (category, published_at desc);

-- ---------- 5. Leads (yêu cầu tư vấn / hợp tác) ----------
create table if not exists public.tc_leads (
  id         bigserial primary key,
  source     text not null default 'home' check (source in ('home','consult','partner')),
  name       text not null,
  phone      text not null,
  email      text,
  company    text,
  need       text,
  message    text,
  status     text not null default 'new' check (status in ('new','read','done')),
  ip         text,
  created_at timestamptz not null default now()
);
create index if not exists idx_tc_leads_created on public.tc_leads (created_at desc);

-- ---------- 6. Tài khoản quản trị ----------
create table if not exists public.tc_admin_users (
  id            uuid primary key default gen_random_uuid(),
  username      text unique not null,
  password_hash text not null,
  role          text not null default 'editor' check (role in ('admin','editor')),
  label         text,
  is_active     boolean not null default true,
  last_login_at timestamptz,
  created_at    timestamptz not null default now()
);

-- ---------- 7. Lịch sử nhập Excel/CSV ----------
create table if not exists public.tc_import_batches (
  id            bigserial primary key,
  dataset       text not null check (dataset in ('tax','bhxh','xuatcanh')),
  filename      text not null,
  rows_total    integer not null default 0,
  rows_inserted integer not null default 0,
  note          text,
  created_by    text,
  created_at    timestamptz not null default now()
);
create index if not exists idx_tc_import_created on public.tc_import_batches (created_at desc);

-- ============================================================
-- RLS: dữ liệu tra cứu đọc công khai; mọi thao tác ghi dùng service_role
-- ============================================================
alter table public.tc_tax_debts      enable row level security;
alter table public.tc_bhxh_debts     enable row level security;
alter table public.tc_exit_bans      enable row level security;
alter table public.tc_articles       enable row level security;
alter table public.tc_leads          enable row level security;
alter table public.tc_admin_users    enable row level security;
alter table public.tc_import_batches enable row level security;

drop policy if exists "tc_tax_read" on public.tc_tax_debts;
create policy "tc_tax_read" on public.tc_tax_debts for select using (true);

drop policy if exists "tc_bhxh_read" on public.tc_bhxh_debts;
create policy "tc_bhxh_read" on public.tc_bhxh_debts for select using (true);

drop policy if exists "tc_exit_read" on public.tc_exit_bans;
create policy "tc_exit_read" on public.tc_exit_bans for select using (true);

drop policy if exists "tc_articles_read" on public.tc_articles;
create policy "tc_articles_read" on public.tc_articles for select using (is_published);

-- tc_leads / tc_admin_users / tc_import_batches: không có policy cho anon
-- => chỉ truy cập được bằng service_role trong API route phía server.

-- Ghi chú: cột search_text là chuỗi đã chuẩn hoá (bỏ dấu, viết thường) do ứng
-- dụng tự điền khi import (hàm normalize() trong lib/format.ts), nhờ đó tìm
-- kiếm không dấu cho kết quả giống hệt bản mockup.
