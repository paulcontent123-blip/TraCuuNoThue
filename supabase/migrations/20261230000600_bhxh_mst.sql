-- Nợ BHXH: thêm mã số thuế. Web chỉ hiển thị những dòng có MST.
alter table public.tc_bhxh_debts add column if not exists mst text;
create index if not exists idx_tc_bhxh_mst on public.tc_bhxh_debts (mst);
