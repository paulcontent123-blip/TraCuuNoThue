-- Bảng cấm/tạm hoãn xuất cảnh có số CMND/CCCD đầy đủ: không cho key công khai đọc trực tiếp.
-- Web vẫn tra cứu được vì máy chủ đọc bằng service_role rồi che số trước khi trả về.
drop policy if exists "tc_exit_read" on public.tc_exit_bans;
