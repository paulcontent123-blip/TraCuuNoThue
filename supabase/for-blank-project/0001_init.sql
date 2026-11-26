-- ============================================================
-- tracuu — Schema Supabase (PostgreSQL)
-- Chạy file này trong Supabase SQL Editor, sau đó chạy supabase/seed.sql
-- ============================================================

create extension if not exists pg_trgm;

-- ---------- 1. Nợ thuế doanh nghiệp ----------
create table if not exists public.tax_debts (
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
create index if not exists idx_tax_debts_amount on public.tax_debts (amount desc);
create index if not exists idx_tax_debts_period on public.tax_debts (period);
create index if not exists idx_tax_debts_search on public.tax_debts using gin (search_text gin_trgm_ops);

-- ---------- 2. Nợ BHXH ----------
create table if not exists public.bhxh_debts (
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
create index if not exists idx_bhxh_debts_amount on public.bhxh_debts (amount desc);
create index if not exists idx_bhxh_debts_period on public.bhxh_debts (period);
create index if not exists idx_bhxh_debts_search on public.bhxh_debts using gin (search_text gin_trgm_ops);

-- ---------- 3. Cá nhân bị tạm hoãn / cấm xuất cảnh ----------
create table if not exists public.exit_bans (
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
create index if not exists idx_exit_bans_date on public.exit_bans (effective_from desc);
create index if not exists idx_exit_bans_search on public.exit_bans using gin (search_text gin_trgm_ops);

-- ---------- 4. Bài viết pháp lý ----------
create table if not exists public.articles (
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
create index if not exists idx_articles_cat on public.articles (category, published_at desc);

-- ---------- 5. Leads (yêu cầu tư vấn / hợp tác) ----------
create table if not exists public.leads (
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
create index if not exists idx_leads_created on public.leads (created_at desc);

-- ---------- 6. Tài khoản quản trị (panel riêng, không dùng Supabase Auth) ----------
create table if not exists public.admin_users (
  id            uuid primary key default gen_random_uuid(),
  username      text unique not null,
  password_hash text not null,
  role          text not null default 'editor' check (role in ('admin','editor')),
  label         text,
  is_active     boolean not null default true,
  last_login_at timestamptz,
  created_at    timestamptz not null default now()
);

-- ---------- 7. Lịch sử import Excel/CSV ----------
create table if not exists public.import_batches (
  id            bigserial primary key,
  dataset       text not null check (dataset in ('tax','bhxh','xuatcanh')),
  filename      text not null,
  rows_total    integer not null default 0,
  rows_inserted integer not null default 0,
  note          text,
  created_by    text,
  created_at    timestamptz not null default now()
);
create index if not exists idx_import_created on public.import_batches (created_at desc);

-- ============================================================
-- RLS: dữ liệu tra cứu đọc công khai; mọi thao tác ghi dùng service_role
-- ============================================================
alter table public.tax_debts     enable row level security;
alter table public.bhxh_debts    enable row level security;
alter table public.exit_bans     enable row level security;
alter table public.articles      enable row level security;
alter table public.leads         enable row level security;
alter table public.admin_users   enable row level security;
alter table public.import_batches enable row level security;

drop policy if exists "tax_debts_read" on public.tax_debts;
create policy "tax_debts_read" on public.tax_debts for select using (true);

drop policy if exists "bhxh_debts_read" on public.bhxh_debts;
create policy "bhxh_debts_read" on public.bhxh_debts for select using (true);

drop policy if exists "exit_bans_read" on public.exit_bans;
create policy "exit_bans_read" on public.exit_bans for select using (true);

drop policy if exists "articles_read" on public.articles;
create policy "articles_read" on public.articles for select using (is_published);

-- leads / admin_users / import_batches: không có policy cho anon
-- => chỉ truy cập được bằng service_role trong API route phía server.

-- Ghi chú: cột search_text là chuỗi đã chuẩn hoá (bỏ dấu, viết thường) do
-- ứng dụng tự điền khi import (hàm normalize() trong lib/format.ts), nhờ đó
-- tìm kiếm không dấu cho kết quả giống hệt bản mockup.
