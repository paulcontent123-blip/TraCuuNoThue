-- ============================================================
-- tracuu — Vá các điểm yếu phát hiện khi rà soát code
--
-- 1. Tự điền cột search_text bằng trigger, để dòng thêm tay trong Supabase
--    vẫn tìm kiếm được (trước đây chỉ ứng dụng mới điền cột này).
-- 2. Bảng đếm lượt gửi form / đăng nhập sai, thay cho bộ đếm trong RAM
--    (bộ đếm cũ mất khi restart và không chia sẻ giữa các máy chủ).
-- 3. Bảng lưu email đăng ký nhận thông báo khi app ra mắt.
--
-- Cách chạy: Supabase Dashboard → SQL Editor → dán toàn bộ file → Run
-- Chạy lại nhiều lần được.
-- ============================================================

-- ---------- 1. Chuẩn hoá chuỗi tìm kiếm ----------
-- Phải cho ra kết quả giống hệt hàm normalize() trong lib/format.ts:
-- gộp cụm chỉ loại hình doanh nghiệp, bỏ dấu, bỏ ký tự đặc biệt, gộp khoảng trắng.
create or replace function public.tc_normalize(txt text)
returns text
language sql
immutable
as $$
  select trim(
    regexp_replace(
      regexp_replace(
        translate(
          regexp_replace(
            regexp_replace(
              regexp_replace(lower(coalesce(txt, '')),
                'công ty cổ phần|ctcp|cty cp|ct cp', 'cp', 'g'),
              'công ty trách nhiệm hữu hạn|công ty tnhh|cty tnhh|cty th', 'tnhh', 'g'),
            'chi nhánh', 'cn', 'g'),
          'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ',
          'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd'),
        '[^a-z0-9]+', ' ', 'g'),
      '\s+', ' ', 'g')
  );
$$;

-- Trigger dùng chung: tên cột cần ghép truyền qua tham số
create or replace function public.tc_set_search_text()
returns trigger
language plpgsql
as $$
declare
  a text;
  b text;
begin
  a := coalesce(to_jsonb(new) ->> TG_ARGV[0], '');
  b := case when TG_ARGV[1] is null then '' else coalesce(to_jsonb(new) ->> TG_ARGV[1], '') end;
  new.search_text := public.tc_normalize(trim(a || ' ' || b));
  return new;
end;
$$;

drop trigger if exists trg_tc_tax_search on public.tc_tax_debts;
create trigger trg_tc_tax_search
  before insert or update on public.tc_tax_debts
  for each row execute function public.tc_set_search_text('name', 'mst');

drop trigger if exists trg_tc_bhxh_search on public.tc_bhxh_debts;
create trigger trg_tc_bhxh_search
  before insert or update on public.tc_bhxh_debts
  for each row execute function public.tc_set_search_text('name');

drop trigger if exists trg_tc_exit_search on public.tc_exit_bans;
create trigger trg_tc_exit_search
  before insert or update on public.tc_exit_bans
  for each row execute function public.tc_set_search_text('full_name', 'id_number');

-- Điền lại cho các dòng đang thiếu
update public.tc_tax_debts
   set search_text = public.tc_normalize(coalesce(name, '') || ' ' || coalesce(mst, ''))
 where search_text is null or search_text = '';

update public.tc_bhxh_debts
   set search_text = public.tc_normalize(coalesce(name, ''))
 where search_text is null or search_text = '';

update public.tc_exit_bans
   set search_text = public.tc_normalize(coalesce(full_name, '') || ' ' || coalesce(id_number, ''))
 where search_text is null or search_text = '';

-- ---------- 2. Đếm lượt truy cập để chống spam ----------
create table if not exists public.tc_rate_limits (
  key          text primary key,
  hits         integer not null default 1,
  window_start timestamptz not null default now()
);
create index if not exists idx_tc_rate_window on public.tc_rate_limits (window_start);

-- ---------- 3. Email đăng ký nhận thông báo app ----------
create table if not exists public.tc_app_subscribers (
  id         bigserial primary key,
  email      text not null,
  source     text default 'app_modal',
  ip         text,
  created_at timestamptz not null default now(),
  unique (email)
);
create index if not exists idx_tc_app_sub_created on public.tc_app_subscribers (created_at desc);

-- ---------- RLS: hai bảng này chỉ server đụng tới ----------
alter table public.tc_rate_limits     enable row level security;
alter table public.tc_app_subscribers enable row level security;
-- Không tạo policy cho anon => chỉ service_role truy cập được.
