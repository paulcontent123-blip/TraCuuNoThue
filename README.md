# tracuu — Tra cứu nợ thuế & BHXH

Nền tảng tra cứu nợ thuế doanh nghiệp, nợ BHXH và danh sách cá nhân bị tạm hoãn/cấm xuất cảnh.
Dự án này thay thế cho nothue trước đây.

**Công nghệ:** Next.js 15 (App Router) · TypeScript · Supabase (PostgreSQL) · CSS thuần

Giao diện được port nguyên từ bản thiết kế [design/tracuunothue.html](design/tracuunothue.html) —
toàn bộ CSS trong `app/globals.css` lấy đúng từ file mockup nên màu sắc, bố cục, dark mode giống hệt.

---

## 1. Cài đặt nhanh

```bash
npm install
```

Điền 3 giá trị Supabase vào `.env.local` (lấy ở Supabase Dashboard → Project Settings → API):

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
ADMIN_SESSION_SECRET=chuoi-ngau-nhien-dai
```

Chạy dev:

```bash
npm run dev
```

Mở http://localhost:3000

> **Chưa điền key cũng chạy được.** Khi thiếu cấu hình Supabase, app tự dùng dữ liệu mẫu
> trích từ mockup (25 DN nợ thuế, 25 DN nợ BHXH, 12 cá nhân xuất cảnh, 8 bài pháp lý) và
> tài khoản demo `admin / tracuu2026`, `editor01 / editor2026`. Mọi thao tác ghi sẽ không lưu.

---

## 2. Tạo bảng trên Supabase

Dự án này **dùng chung project Supabase với nothue**, nên bộ bảng của tracuu có tiền tố `tc_`
để không đụng tới các bảng cũ (`tax_debts`, `bhxh_debts`, `businesses`, `posts`... giữ nguyên).

Vào Supabase Dashboard → **SQL Editor**, dán và chạy:

- [`supabase/migrations/0002_tracuu_tables.sql`](supabase/migrations/0002_tracuu_tables.sql) — tạo 7 bảng dữ liệu `tc_*` + index + RLS
- [`supabase/migrations/20261119000300_site_content.sql`](supabase/migrations/20261119000300_site_content.sql) — 4 bảng nội dung website, nạp sẵn nội dung đang hiển thị
- [`supabase/migrations/20261126000400_hardening.sql`](supabase/migrations/20261126000400_hardening.sql) — trigger tự điền cột tìm kiếm, bảng chống spam, bảng email đăng ký app

Rồi chuyển dữ liệu từ bảng cũ của nothue sang:

```bash
node scripts/migrate-from-nothue.mjs           # xem trước, không ghi gì
node scripts/migrate-from-nothue.mjs --apply   # ghi thật
```

Script chỉ **đọc** bảng cũ, không sửa/xoá gì. Nó chuyển:

| Bảng cũ (nothue) | → Bảng mới (tracuu) | Ghi chú |
|---|---|---|
| `tax_debts` + `businesses` | `tc_tax_debts` | Ghép tên/địa chỉ từ `businesses`, bù số 0 đầu MST, kỳ lấy theo `data_date` |
| `posts` | `tc_articles` | Map danh mục WordPress → 4 danh mục của tracuu, giữ nội dung HTML |
| `contact_requests` | `tc_leads` | |
| `bhxh_debts` | `tc_bhxh_debts` | **Mặc định bỏ qua** — bảng này trùng hệt `tax_debts` (cùng 399 MST, cùng số tiền) và thiếu số lao động, cơ quan quản lý. Thêm `--bhxh` nếu vẫn muốn chuyển |

Tuỳ chọn khác: `--period "T9/2026"` để đặt kỳ công bố cho toàn bộ dòng nợ thuế.

> **Project Supabase trống (không có dữ liệu nothue)?** Dùng
> [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) (tên bảng không tiền tố)
> và [`supabase/seed.sql`](supabase/seed.sql), đồng thời xoá các dòng `SUPABASE_TABLE_*` trong `.env.local`.

Các bảng được tạo (tên trong ngoặc là tên thật khi dùng chung project với nothue):

| Bảng | Nội dung |
|---|---|
| `tax_debts` (`tc_tax_debts`) | Doanh nghiệp nợ thuế |
| `bhxh_debts` (`tc_bhxh_debts`) | Đơn vị nợ BHXH |
| `exit_bans` (`tc_exit_bans`) | Cá nhân bị tạm hoãn/cấm xuất cảnh |
| `articles` (`tc_articles`) | Bài viết pháp lý |
| `leads` (`tc_leads`) | Yêu cầu tư vấn / đăng ký hợp tác |
| `admin_users` (`tc_admin_users`) | Tài khoản quản trị (admin / editor) |
| `import_batches` (`tc_import_batches`) | Lịch sử nhập Excel/CSV |

Nội dung website (sửa trong Supabase là web đổi theo, không cần sửa code):

| Bảng | Nội dung |
|---|---|
| `tc_partners` | Danh sách đối tác chạy ở trang chủ |
| `tc_services` | 3 nhóm dịch vụ (trang chủ + trang Hỗ trợ) |
| `tc_partnership_models` | Các mô hình hợp tác (trang chủ + trang Hợp tác) |
| `tc_settings` | Tên thương hiệu, nguồn dữ liệu, lựa chọn trong form, thông tin app |

**RLS:** `tax_debts`, `bhxh_debts`, `exit_bans`, `articles` cho đọc công khai (anon key).
`leads`, `admin_users`, `import_batches` chỉ truy cập được bằng `service_role` phía server.

### Nếu Supabase sẵn có dùng tên bảng khác

Không cần sửa code — khai báo biến môi trường trong `.env.local`:

```
SUPABASE_TABLE_TAX_DEBTS=ten_bang_cua_ban
SUPABASE_TABLE_BHXH_DEBTS=...
```

Nếu **tên cột** khác, chỉ cần sửa phần map trong [`lib/data/lookup.ts`](lib/data/lookup.ts)
(mỗi bảng có một hàm map rõ ràng ở một chỗ duy nhất).

---

## 3. Tạo tài khoản quản trị

```bash
node scripts/create-admin.mjs admin MatKhauCuaBan admin
node scripts/create-admin.mjs editor01 MatKhauEditor editor
```

Mật khẩu được băm bằng bcrypt rồi ghi vào `admin_users`.

**Phân quyền**

| Chức năng | Quản trị viên | Biên tập viên |
|---|---|---|
| Xem & xử lý leads | ✅ | ✅ |
| Đăng bài pháp lý | ✅ | ✅ |
| Xoá bài viết | ✅ | ❌ |
| Nhập dữ liệu Excel/CSV | ✅ | ❌ |
| Quản lý tài khoản | ✅ | ❌ |

**Mở panel quản trị:** nút "Đăng nhập" trên thanh nav, biểu tượng ⚙ ở footer,
hoặc gõ `admin` trên bàn phím ở bất kỳ trang nào (giữ nguyên phím tắt của mockup).

---

## 4. Nhập dữ liệu bằng Excel / CSV

Panel quản trị → tab **📂 Nhập Excel/CSV**:

1. Chọn loại dữ liệu (Nợ thuế / Nợ BHXH / Cấm xuất cảnh)
2. Chọn file `.xlsx` hoặc `.csv` (tối đa 25MB, dòng đầu là tiêu đề cột)
3. Hệ thống tự dò cột theo tiêu đề tiếng Việt (không phân biệt hoa thường, có dấu hay không)
   và hiển thị 10 dòng đầu để kiểm tra
4. Tick "Xoá toàn bộ dữ liệu cũ" nếu đang nhập kỳ công bố mới, rồi bấm ghi

File mẫu nằm trong thư mục [`templates/`](templates).

Cột được chấp nhận:

- **Nợ thuế:** Mã số thuế\*, Tên doanh nghiệp\*, Số tiền nợ\*, Kỳ\*, Địa chỉ, Nguồn
- **Nợ BHXH:** Tên doanh nghiệp\*, Số tiền nợ\*, Kỳ\*, Địa chỉ, Số NLĐ, Số tháng, Cơ quan quản lý
- **Cấm xuất cảnh:** Họ và tên\*, Năm sinh, CMND/CCCD, Lý do, Cơ quan ban hành, Hiệu lực

(\* bắt buộc). Số tiền chấp nhận cả dạng `2.500.000.000` hay `2,500,000,000`.
Ngày chấp nhận `dd/mm/yyyy` hoặc `yyyy-mm-dd`.

Khi ghi, app tự sinh cột `search_text` (chuỗi không dấu) để tìm kiếm tiếng Việt
không dấu cho kết quả giống hệt bản mockup.

---

## 5. Cấu trúc thư mục

```
app/
  layout.tsx           Layout chung: nav, footer, modal, dark mode
  page.tsx             Trang chủ
  tra-cuu/             Tra cứu 3 tab (nợ thuế / BHXH / xuất cảnh)
  phap-ly/             Bài viết pháp lý + lọc danh mục
  ho-tro/              3 nhóm dịch vụ
  hop-tac/             4 mô hình hợp tác + form đối tác
  api/
    lookup/            Tra cứu + chi tiết (đối chiếu chéo thuế ↔ BHXH)
    leads/             Nhận yêu cầu tư vấn (có chống spam theo IP)
    admin/             Đăng nhập, leads, bài viết, tài khoản, import
components/
  Nav, Footer, UiProvider      Khung giao diện & modal dùng chung
  home/ tracuu/ phaply/ hoptac/ Thành phần từng trang
  admin/                        Panel quản trị (4 tab)
  modals/                       Modal tải app & đặt lịch tư vấn
lib/
  data/                Truy xuất Supabase (lookup, articles, leads, accounts, importer)
  auth/session.ts      Phiên đăng nhập admin (JWT trong cookie httpOnly)
  format.ts            normalize / matchQuery / định dạng tiền — port từ mockup
  seed-data.ts         Dữ liệu mẫu trích từ mockup
supabase/              Migration + seed SQL
templates/             File CSV mẫu để nhập dữ liệu
design/                Bản thiết kế gốc (tracuunothue.html)
```

---

## 6. Lệnh thường dùng

```bash
npm run dev          # chạy dev (http://localhost:3000)
npm run build        # build production
npm run start        # chạy bản build
npm run typecheck    # kiểm tra TypeScript
npm run lint         # kiểm tra ESLint
```

---

## 7. Deploy

Deploy lên Vercel (hoặc bất kỳ nền tảng nào chạy Node 20+):

1. Push code lên GitHub, import vào Vercel
2. Khai báo 4 biến môi trường: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SESSION_SECRET`
3. `ADMIN_SESSION_SECRET` phải là chuỗi ngẫu nhiên dài tối thiểu 24 ký tự, khác với bản local.
   Bản production **từ chối chạy** chức năng đăng nhập nếu thiếu biến này — cố ý như vậy để
   không bao giờ chạy thật bằng khoá mặc định.

**Lưu ý bảo mật:** `SUPABASE_SERVICE_ROLE_KEY` chỉ được dùng trong API route phía server
(`lib/supabase/admin.ts`), không bao giờ gửi xuống trình duyệt.
