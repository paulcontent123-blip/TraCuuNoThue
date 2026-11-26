# Chỉ dùng cho project Supabase TRỐNG

Hai file trong thư mục này tạo bảng với tên **không có tiền tố**
(`tax_debts`, `bhxh_debts`, `articles`...) và nạp dữ liệu mẫu từ bản thiết kế.

**KHÔNG chạy chúng trên project Supabase đang dùng chung với nothue** — vì
nothue đã có sẵn bảng `tax_debts`, `bhxh_debts`, `businesses`, `posts`:

- `0001_init.sql` sẽ bật RLS lên chính bảng cũ của nothue → nothue không đọc được dữ liệu nữa.
- `seed.sql` sẽ chèn dữ liệu mẫu (bịa theo mockup) vào bảng thật của nothue.

Project hiện tại dùng bộ bảng `tc_*` trong `supabase/migrations/`.
Hai file này được giữ lại phòng khi cần dựng một project Supabase mới hoàn toàn.
