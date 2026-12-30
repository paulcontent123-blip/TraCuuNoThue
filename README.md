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

## 2. Cơ sở dữ liệu (Supabase)

### Nguyên tắc: tracuu chỉ dùng bảng riêng của mình

Project Supabase này dùng chung với nothue, nhưng **tracuu chỉ đọc và ghi các bảng có tiền tố `tc_`**.
Các bảng của nothue (`tax_debts`, `bhxh_debts`, `businesses`, `posts`, `faqs`, `contact_requests`,
`users`...) **không bao giờ bị đụng tới**.

Quy tắc này được bảo vệ bằng code: tên bảng mặc định đã là `tc_*`, và nếu ai đó cố tình đặt biến
`SUPABASE_TABLE_*` trỏ vào tên không có tiền tố `tc_` thì ứng dụng từ chối khởi động
(xem [`lib/supabase/env.ts`](lib/supabase/env.ts)). Vì tracuu ghi dữ liệu bằng service_role,
đây là lớp chặn để không thể làm hỏng dữ liệu nothue do cấu hình nhầm.

**Dữ liệu ban đầu: không có.** Các bảng dữ liệu tra cứu, bài viết và liên hệ bắt đầu trống; nhập dữ liệu
qua panel quản trị (tab Nhập Excel/CSV, Đăng bài) hoặc để khách gửi liên hệ.

### Tạo bảng

Chạy lần lượt các file trong [`supabase/migrations/`](supabase/migrations) bằng Supabase Dashboard → **SQL Editor**
(dán nội dung rồi Run), hoặc bằng `npm run db:push` nếu đã cấu hình `SUPABASE_DB_URL`:

1. `20261117000200_tracuu_tables.sql` — 7 bảng dữ liệu + index + RLS
2. `20261119000300_site_content.sql` — 4 bảng nội dung website (đối tác, dịch vụ, mô hình hợp tác, thiết lập) kèm nội dung mặc định
3. `20261126000400_hardening.sql` — trigger tự điền cột tìm kiếm, bảng chống spam, bảng email đăng ký app
4. `20261208000500_protect_exit_bans.sql` — chỉ máy chủ được đọc bảng xuất cảnh (bảng có số CMND/CCCD)

Các file này chỉ tạo bảng `tc_*` nên chạy được cả trên project Supabase trống lẫn project đang có bảng nothue.

| Bảng | Nội dung |
|---|---|
| `tc_tax_debts` | Doanh nghiệp nợ thuế |
| `tc_bhxh_debts` | Đơn vị nợ BHXH |
| `tc_exit_bans` | Cá nhân bị tạm hoãn/cấm xuất cảnh |
| `tc_articles` | Bài viết pháp lý |
| `tc_leads` | Yêu cầu tư vấn / đăng ký hợp tác |
| `tc_admin_users` | Tài khoản quản trị (admin / editor) |
| `tc_import_batches` | Lịch sử nhập Excel/CSV |
| `tc_partners` | Danh sách đối tác chạy ở trang chủ |
| `tc_services` | Các nhóm dịch vụ (trang chủ + trang Hỗ trợ) |
| `tc_partnership_models` | Các mô hình hợp tác (trang chủ + trang Hợp tác) |
| `tc_settings` | Tên thương hiệu, nguồn dữ liệu, lựa chọn trong form, thông tin app |
| `tc_rate_limits` | Bộ đếm chống spam form và dò mật khẩu |
| `tc_app_subscribers` | Email đăng ký nhận thông báo khi app ra mắt |

**RLS:** `tc_tax_debts`, `tc_bhxh_debts`, `tc_exit_bans`, `tc_articles` và các bảng nội dung website cho đọc
công khai (anon key). `tc_leads`, `tc_admin_users`, `tc_import_batches`, `tc_rate_limits`,
`tc_app_subscribers` chỉ truy cập được bằng `service_role` phía server.

### Mục Pháp lý: nội dung ban đầu theo bản thiết kế

`node scripts/seed-legal-articles.mjs --apply` nạp 8 bài đúng như trong [design/tracuunothue.html](design/tracuunothue.html)
(tiêu đề, danh mục, ngày, tóm tắt, nội dung) vào `tc_articles`. Script từ chối chạy khi bảng đã có bài, và với
`--force` chỉ thêm bài còn thiếu, không ghi đè bài bạn đã sửa.

Thứ tự bài trên web là **thứ tự đăng, bài mới đăng nằm trên cùng**; ngày hiển thị là ngày ghi trên bài
(`published_at`), không dùng để xếp thứ tự. Nhờ vậy trang chủ lấy đúng 4 bài đầu như bản thiết kế.

### Tiện ích chuyển dữ liệu một lần từ nothue (không bắt buộc)

[`scripts/migrate-from-nothue.mjs`](scripts/migrate-from-nothue.mjs) có thể sao chép dữ liệu từ bảng cũ của nothue
sang bảng `tc_*` (chỉ **đọc** bảng cũ). Không cần chạy nếu bạn muốn tracuu bắt đầu với dữ liệu riêng.
Script từ chối chạy khi bảng đích đã có dữ liệu.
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
- **Nợ BHXH:** Tên doanh nghiệp\*, Số tiền nợ\*, Kỳ\*, Địa chỉ, Số NLĐ, Số tháng, Cơ quan quản lý, Mã số thuế (dòng không có MST sẽ không hiển thị trên web)
- **Cấm xuất cảnh:** Họ và tên\*, Năm sinh, CMND/CCCD, MST công ty, Lý do, Cơ quan ban hành, Hiệu lực

(* bắt buộc). Tên cột tiếng Anh cũng được nhận: `MST`, `Company`, `Address`/`Adress`, `Money`, `Month`.

**File không có cột Kỳ?** Điền ô **Kỳ công bố** (ví dụ `T9/2026`) trong form nhập; giá trị này áp dụng cho
các dòng chưa có kỳ, và bản xem trước tự cập nhật khi bạn đổi kỳ. Cột không dùng cho loại dữ liệu đang chọn
(ví dụ `Month` khi nhập nợ thuế) được báo là "Cột bỏ qua".

Dòng bị loại sẽ kèm lý do: MST không có chữ số (như `KHONG CO MST`) hoặc không phải MST 10/13 số hay CCCD 12 số (nợ thuế),
thiếu trường bắt buộc, hoặc trùng (MST, kỳ) trong cùng file.

Số tiền chấp nhận cả dạng `2.500.000.000` hay `2,500,000,000`.
Ngày chấp nhận `dd/mm/yyyy` hoặc `yyyy-mm-dd`.

Khi ghi, app tự sinh cột `search_text` (chuỗi không dấu) để tìm kiếm tiếng Việt
không dấu cho kết quả giống hệt bản mockup.

---

## 4b. Soạn bài viết và ảnh Cloudinary

Panel quản trị → tab **📝 Đăng bài** có trình soạn thảo với thanh công cụ:
**B**, *I*, H1–H3, List, căn Trái/Giữa/Phải, Chèn ảnh, Chèn bảng, Quote và **Xóa định dạng**.
Tick "Hiển thị mục lục" để bài tự có mục lục từ các tiêu đề H1–H3 (cần từ 2 tiêu đề trở lên).

- Nội dung lưu dạng HTML đã làm sạch (bỏ script, iframe, sự kiện onclick...; thuộc tính style chỉ giữ căn lề)
- Dán từ Word/Google Docs được làm sạch tự động (bỏ style, font, class thừa)
- Dán ảnh (Ctrl+V) vào bài cũng tự tải lên Cloudinary
- Tóm tắt để trống thì tự lấy từ đầu bài viết

**Sửa bài viết đã đăng:** trong tab Đăng bài, bấm **Sửa** ở hàng bài cần chỉnh. Bài được nạp vào đúng form đăng bài
(tiêu đề, danh mục, ngày đăng, tóm tắt, mục lục, nội dung); bài văn bản thuần như 8 bài mẫu ban đầu được chuyển
thành các đoạn để soạn thảo. Sửa không đổi đường dẫn (slug), thứ tự đăng hay trạng thái hiển thị của bài.
Quản trị viên và biên tập viên đều sửa được; chỉ quản trị viên được xoá. Lưu xong trang công khai cập nhật ngay.

Ảnh tải lên Cloudinary qua `/api/admin/upload` (chỉ khi đã đăng nhập), nhận JPG/PNG/WebP/GIF
tối đa 8MB, kiểm tra định dạng thật bằng byte đầu file, và lưu vào folder:

| Loại | Folder mặc định | Đổi bằng biến môi trường |
|---|---|---|
| Ảnh trong bài viết | `nothue/article-content` | `CLOUDINARY_FOLDER_CONTENT` |
| Ảnh đại diện bài | `nothue/article-covers` | `CLOUDINARY_FOLDER_COVER` |

Cần 3 biến `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` trong `.env.local`.
Ảnh chèn vào bài dùng link đã tối ưu (tự chọn định dạng và chất lượng, tối đa 1600px); GIF giữ nguyên.

## 4c. Quản lý nội dung website từ panel

Quản trị viên (không phải biên tập viên) có 2 tab quản lý nội dung hiển thị công khai:

| Tab | Quản lý | Hiện ở |
|---|---|---|
| 🛠️ **Hỗ trợ** | Các nhóm dịch vụ (tiêu đề, mô tả, màu, gạch đầu dòng, thẻ chi tiết, ghi chú phí) và lựa chọn "Nhu cầu hỗ trợ" trong form | Trang Hỗ trợ + khối "Hỗ trợ giải quyết" ở trang chủ + form trang chủ |
| 🤝 **Hợp tác** | Mô hình hợp tác (tiêu đề, mô tả, lợi ích, màu, nút), danh sách đối tác chạy ở trang chủ, lựa chọn "Hình thức hợp tác" trong form | Trang Hợp tác + khối "Mô hình hợp tác" ở trang chủ + dải đối tác + form |

- Thêm, sửa, xoá, **ẩn/hiện** (ẩn thì khách không thấy nhưng vẫn giữ để bật lại), đổi thứ tự bằng nút ↑ ↓
- Lưu xong trang công khai **cập nhật ngay**, không phải chờ cache 5 phút
- Số thứ tự 01, 02, 03 của dịch vụ tự tính theo vị trí nên luôn liền mạch
- Tiêu đề ngắn ở trang chủ để trống thì tự dùng tiêu đề chính
- Các thiết lập khác (tên thương hiệu, nguồn dữ liệu, thông tin app, cam kết tư vấn) vẫn sửa trong bảng `tc_settings` trên Supabase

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
