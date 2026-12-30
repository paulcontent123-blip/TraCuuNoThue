-- Cấm xuất cảnh: MST công ty liên quan, để tra cứu theo mã số thuế.
alter table public.tc_exit_bans add column if not exists company_mst text;
create index if not exists idx_tc_exit_company_mst on public.tc_exit_bans (company_mst);
