-- ============================================================
-- tracuu — Nội dung website đưa từ code lên database
--
-- Gồm: danh sách đối tác, 3 nhóm dịch vụ, 4 mô hình hợp tác và các
-- thiết lập chung (nguồn dữ liệu, lựa chọn trong form, thông tin app).
--
-- Cách chạy: Supabase Dashboard → SQL Editor → dán toàn bộ file → Run
-- Chạy lại nhiều lần được (dùng if not exists / on conflict do nothing).
-- ============================================================

-- ---------- 1. Đối tác (dải logo chạy ở trang chủ) ----------
create table if not exists public.tc_partners (
  id         bigserial primary key,
  name       text not null,
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  unique (name)
);

-- ---------- 2. Nhóm dịch vụ hỗ trợ ----------
create table if not exists public.tc_services (
  id           bigserial primary key,
  code         text unique not null,          -- sv1 | sv2 | sv3
  number       text not null,                 -- 01 | 02 | 03
  title        text not null,                 -- tiêu đề ở trang Hỗ trợ
  home_title   text not null,                 -- tiêu đề ngắn ở trang chủ
  summary      text,                          -- mô tả ngắn ở trang chủ
  description  text,                          -- mô tả dài ở trang Hỗ trợ
  badge_label  text,                           -- nhãn nút trong thẻ lớn
  accent       text not null default 'blue' check (accent in ('blue','teal','amber')),
  home_bullets jsonb not null default '[]'::jsonb,   -- ["...", "..."]
  detail_cards jsonb not null default '[]'::jsonb,   -- [{"heading":"...","items":["..."]}]
  price_note   text,
  sort_order   integer not null default 0,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);

-- ---------- 3. Mô hình hợp tác ----------
create table if not exists public.tc_partnership_models (
  id          bigserial primary key,
  code        text unique not null,           -- hop1..hop4
  icon        text,
  label       text,                           -- nhãn nhỏ phía trên tiêu đề
  title       text not null,
  home_desc   text,                           -- mô tả ngắn ở thẻ trang chủ
  description text,                           -- mô tả dài ở trang Hợp tác
  benefits    jsonb not null default '[]'::jsonb,  -- [{"icon","title","desc"}]
  fit_note    text,                           -- dòng "Phù hợp: ..."
  cta_label   text,
  form_value  text,                           -- giá trị điền sẵn vào form
  accent      text not null default 'blue' check (accent in ('blue','teal','amber')),
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------- 4. Thiết lập chung (key/value) ----------
create table if not exists public.tc_settings (
  key        text primary key,
  value      jsonb not null,
  note       text,
  updated_at timestamptz not null default now()
);

-- ---------- RLS: nội dung website đọc công khai ----------
alter table public.tc_partners            enable row level security;
alter table public.tc_services            enable row level security;
alter table public.tc_partnership_models  enable row level security;
alter table public.tc_settings            enable row level security;

drop policy if exists "tc_partners_read" on public.tc_partners;
create policy "tc_partners_read" on public.tc_partners for select using (is_active);

drop policy if exists "tc_services_read" on public.tc_services;
create policy "tc_services_read" on public.tc_services for select using (is_active);

drop policy if exists "tc_models_read" on public.tc_partnership_models;
create policy "tc_models_read" on public.tc_partnership_models for select using (is_active);

drop policy if exists "tc_settings_read" on public.tc_settings;
create policy "tc_settings_read" on public.tc_settings for select using (true);

-- ============================================================
-- DỮ LIỆU: chuyển nguyên nội dung đang hiển thị trên web vào đây
-- ============================================================

-- ---------- Đối tác ----------
insert into public.tc_partners (name, sort_order) values
  ('Deloitte Vietnam', 1), ('PwC Việt Nam', 2), ('KPMG', 3), ('Ernst & Young', 4),
  ('Grant Thornton', 5), ('BDO Vietnam', 6), ('Mazars', 7), ('RSM Vietnam', 8),
  ('Baker McKenzie', 9), ('Russin & Vecchi', 10), ('VILAF', 11), ('Vision & Associates', 12),
  ('Frasers Law', 13), ('Indochine Counsel', 14), ('YKVN Lawyers', 15), ('LNT & Partners', 16)
on conflict (name) do nothing;

-- ---------- Dịch vụ ----------
insert into public.tc_services
  (code, number, title, home_title, summary, description, badge_label, accent, home_bullets, detail_cards, price_note, sort_order)
values
(
  'sv1', '01',
  'Tư vấn & giải đáp chung',
  'Tư vấn & giải đáp',
  'Tư vấn pháp lý chuyên sâu về thuế và bảo hiểm xã hội, giúp doanh nghiệp hiểu rõ quyền và nghĩa vụ.',
  'Dịch vụ tư vấn pháp lý chuyên sâu dành cho doanh nghiệp và cá nhân cần giải đáp thắc mắc về tình trạng nợ thuế, nợ bảo hiểm xã hội và các nghĩa vụ pháp lý liên quan.',
  'Đặt lịch tư vấn', 'blue',
  '["Giải đáp thắc mắc về nợ thuế, BHXH","Tư vấn lộ trình xử lý vi phạm","Hướng dẫn thủ tục miễn, giảm tiền chậm nộp","Đánh giá rủi ro trước giao dịch"]'::jsonb,
  '[{"heading":"📋 Phạm vi tư vấn","items":["Giải thích tình trạng nợ, mức phạt chậm nộp","Phân tích rủi ro pháp lý cho doanh nghiệp","Hướng dẫn đọc & hiểu thông báo từ cơ quan thuế","Tư vấn quyền khiếu nại và thủ tục phúc đáp","Đánh giá trước khi ký kết hợp đồng mua bán, M&A"]},{"heading":"🎯 Phù hợp với ai","items":["Doanh nghiệp mới phát hiện nợ qua tra cứu","Cá nhân cần kiểm tra trước khi hợp tác kinh doanh","Kế toán, nhân sự cần cập nhật quy định mới","Nhà đầu tư cần thẩm định pháp lý đối tác"]}]'::jsonb,
  'ℹ️ Phí dịch vụ: Vui lòng điền thông tin để nhận báo phí phù hợp với từng trường hợp cụ thể.',
  1
),
(
  'sv2', '02',
  'Thực thi giải quyết hồ sơ',
  'Thực thi hồ sơ',
  'Đồng hành thực hiện toàn bộ quy trình pháp lý để giải quyết dứt điểm tình trạng nợ đọng.',
  'Đội ngũ chuyên gia đại diện doanh nghiệp trong toàn bộ quá trình xử lý hồ sơ nợ thuế, nợ BHXH với cơ quan nhà nước. Cam kết tiến độ và kết quả rõ ràng.',
  'Gửi hồ sơ', 'teal',
  '["Lập hồ sơ xin gia hạn, miễn nộp phạt","Đại diện làm việc với cơ quan thuế, BHXH","Theo dõi tiến độ xử lý hồ sơ","Hoàn tất thủ tục khôi phục trạng thái"]'::jsonb,
  '[{"heading":"🔧 Quy trình thực thi","items":["Tiếp nhận & phân loại hồ sơ nợ đọng","Lập kế hoạch xử lý và báo cáo tiến độ","Soạn thảo công văn, đơn xin gia hạn/miễn nộp","Đại diện làm việc trực tiếp với cơ quan thuế, BHXH","Theo dõi và phản hồi kết quả xử lý"]},{"heading":"📂 Loại hồ sơ xử lý","items":["Hồ sơ xin gia hạn nộp thuế","Đơn xin miễn, giảm tiền chậm nộp","Hồ sơ nộp dần tiền nợ BHXH","Hồ sơ xin xóa nợ khó thu","Thủ tục khôi phục mã số thuế bị khóa"]}]'::jsonb,
  'ℹ️ Phí dịch vụ: Vui lòng điền thông tin để nhận báo phí phù hợp với từng trường hợp cụ thể.',
  2
),
(
  'sv3', '03',
  'Các trường hợp đặc biệt',
  'Trường hợp đặc biệt',
  'Hỗ trợ xử lý các tình huống phức tạp liên quan đến xuất nhập cảnh và tranh chấp pháp lý.',
  'Xử lý khẩn cấp các tình huống phức tạp và nhạy cảm: tạm hoãn xuất cảnh, cấm xuất cảnh do nợ thuế, mạo danh doanh nghiệp và tranh chấp hành chính đặc thù.',
  'Liên hệ khẩn', 'amber',
  '["Gỡ tạm hoãn, cấm xuất cảnh khẩn cấp","Xử lý mạo danh doanh nghiệp","Khiếu nại quyết định hành chính thuế","Hỗ trợ pháp lý doanh nghiệp FDI"]'::jsonb,
  '[{"heading":"✈️ Xuất nhập cảnh","items":["Xác minh & gỡ tạm hoãn xuất cảnh khẩn cấp","Giải quyết cấm xuất cảnh do nợ thuế cá nhân","Tư vấn phương án nộp thuế để được xuất cảnh","Hỗ trợ trường hợp khẩn có lịch công tác quốc tế"]},{"heading":"⚠️ Trường hợp đặc thù","items":["Xử lý mạo danh cá nhân lập công ty trái phép","Khiếu nại quyết định hành chính sai sót","Hỗ trợ pháp lý doanh nghiệp FDI có vướng mắc","Tư vấn tái cơ cấu để thoát tình trạng nợ phức tạp"]}]'::jsonb,
  'ℹ️ Phí dịch vụ: Vui lòng điền thông tin để nhận báo phí phù hợp với từng trường hợp cụ thể.',
  3
)
on conflict (code) do nothing;

-- ---------- Mô hình hợp tác ----------
insert into public.tc_partnership_models
  (code, icon, label, title, home_desc, description, benefits, fit_note, cta_label, form_value, accent, sort_order)
values
(
  'hop1', '⚖️', 'Hợp tác nghề nghiệp',
  'Dịch vụ thuế, pháp lý & kiểm toán',
  'Hợp tác giới thiệu khách hàng và đồng hành xử lý hồ sơ với các công ty thuế, luật, kiểm toán.',
  'Dành cho công ty tư vấn thuế, văn phòng luật, công ty kiểm toán muốn hợp tác giới thiệu khách hàng hoặc đồng hành xử lý hồ sơ.',
  '[{"icon":"🤝","title":"Giới thiệu khách hàng","desc":"Tiếp cận tệp doanh nghiệp đang có nhu cầu giải quyết nợ thuế, BHXH, nhận hoa hồng hấp dẫn."},{"icon":"📋","title":"Đồng xử lý hồ sơ","desc":"Cùng tham gia vào quy trình xử lý hồ sơ pháp lý phức tạp theo thỏa thuận phân chia dịch vụ."},{"icon":"📊","title":"Chia sẻ dữ liệu","desc":"Truy cập công cụ tra cứu nội bộ phục vụ thẩm định đối tác và rà soát trước giao dịch."},{"icon":"🎓","title":"Đào tạo & cập nhật","desc":"Tham gia workshop nội bộ về quy định thuế BHXH mới nhất, co-branding nội dung chuyên môn."}]'::jsonb,
  'Phù hợp: Công ty tư vấn thuế · Văn phòng luật · Công ty kiểm toán · Đại lý thuế',
  'Đăng ký hợp tác →', 'Dịch vụ thuế / pháp lý / kiểm toán', 'blue', 1
),
(
  'hop2', '📢', 'Hợp tác truyền thông',
  'Quảng cáo & banner trên nền tảng',
  'Tiếp cận doanh nghiệp và kế toán trực tiếp qua các vị trí quảng cáo hiệu quả trên nền tảng.',
  'Dành cho thương hiệu, dịch vụ và sản phẩm muốn tiếp cận tệp doanh nghiệp và kế toán trực tiếp thông qua các vị trí hiển thị chiến lược.',
  '[{"icon":"🎯","title":"Tệp khách hàng B2B chất lượng","desc":"Hơn 10.000 lượt tra cứu mỗi tháng từ kế toán, CFO, chủ doanh nghiệp và nhà đầu tư."},{"icon":"📌","title":"Vị trí hiển thị đa dạng","desc":"Banner header, sidebar, giữa kết quả tra cứu, popup theo ngữ cảnh và email newsletter."},{"icon":"📈","title":"Báo cáo hiệu quả","desc":"Theo dõi lượt hiển thị, click, chuyển đổi theo tuần. Dashboard báo cáo trực tiếp."},{"icon":"💡","title":"Nội dung được tài trợ","desc":"Đặt bài viết tài trợ, infographic hoặc case study được gắn nhãn rõ ràng trong mục pháp lý."}]'::jsonb,
  'Phù hợp: Phần mềm kế toán · Bảo hiểm doanh nghiệp · Ngân hàng · Legal tech',
  'Đặt quảng cáo →', 'Quảng cáo / banner', 'amber', 2
),
(
  'hop3', '💼', 'Hợp tác tài chính',
  'Gói quản trị tài sản (Wealth Management)',
  'Phân phối gói quản trị tài sản đến tệp khách hàng doanh nghiệp đang cần tái cơ cấu tài chính.',
  'Dành cho công ty quản lý quỹ, tư vấn đầu tư cá nhân và tổ chức muốn phân phối sản phẩm đến tệp khách hàng doanh nghiệp đang tái cơ cấu tài chính.',
  '[{"icon":"👥","title":"Tệp khách hàng tiềm năng","desc":"Doanh nghiệp vừa xử lý xong nợ thuế BHXH thường có nhu cầu tái cơ cấu và đầu tư lại lợi nhuận."},{"icon":"📦","title":"Tích hợp sản phẩm","desc":"Gói WM được giới thiệu tự nhiên trong quy trình tư vấn tài chính sau khi giải quyết hồ sơ."},{"icon":"🔗","title":"Co-marketing","desc":"Cùng ra mắt nội dung chuyên sâu về quản lý tài sản, tổ chức hội thảo và thu hút leads."},{"icon":"💰","title":"Mô hình doanh thu rõ ràng","desc":"Hoa hồng giới thiệu minh bạch theo từng sản phẩm được ký kết trong hợp đồng hợp tác."}]'::jsonb,
  'Phù hợp: Công ty quản lý quỹ · IFA · Công ty chứng khoán · Tư vấn tài chính độc lập',
  'Đề xuất hợp tác →', 'Quản trị tài sản (Wealth Management)', 'teal', 3
),
(
  'hop4', '🏦', 'Hợp tác tín dụng',
  'Vay tài chính doanh nghiệp',
  'Kết nối tổ chức tín dụng với doanh nghiệp đang cần vốn lưu động hoặc tái cơ cấu nợ.',
  'Dành cho ngân hàng, fintech, công ty tài chính và quỹ tín dụng muốn tiếp cận doanh nghiệp đang có nhu cầu vốn lưu động hoặc tái cơ cấu nợ sau khi giải quyết thuế BHXH.',
  '[{"icon":"🏭","title":"Doanh nghiệp đã được thẩm định","desc":"Khách hàng đã qua quy trình tra cứu và tư vấn, thông tin tài chính sơ bộ đã được xác minh."},{"icon":"⚡","title":"Nhu cầu vốn rõ ràng","desc":"Doanh nghiệp có nhu cầu vốn cụ thể: bổ sung vốn lưu động, đầu tư mở rộng sau xử lý hồ sơ."},{"icon":"🔒","title":"Quy trình bảo mật","desc":"Giới thiệu khách hàng qua đầu mối được chỉ định, bảo mật thông tin theo chuẩn ngành tài chính."},{"icon":"📊","title":"Báo cáo định kỳ","desc":"Theo dõi pipeline giới thiệu, tỷ lệ chuyển đổi và hiệu quả hợp tác theo tháng."}]'::jsonb,
  'Phù hợp: Ngân hàng thương mại · Công ty tài chính · Fintech · Quỹ tín dụng nhân dân',
  'Liên hệ hợp tác →', 'Vay tài chính doanh nghiệp', 'blue', 4
)
on conflict (code) do nothing;

-- ---------- Thiết lập chung ----------
insert into public.tc_settings (key, value, note) values
(
  'site',
  '{"name":"tracuu","sub":"Nợ thuế & BHXH","domain":"tracuu.vn"}'::jsonb,
  'Tên thương hiệu hiển thị ở header, footer'
),
(
  'data_sources',
  '{"tax":"Cục Thuế TP.HCM","bhxh":"BHXH TP.HCM","tax_period_fallback":"T7/2026","bhxh_period_fallback":"T3/2026"}'::jsonb,
  'Tên cơ quan nguồn dữ liệu và kỳ hiển thị khi chưa có dữ liệu'
),
(
  'need_options',
  '["Tư vấn nợ thuế","Tư vấn nợ BHXH","Gỡ tạm hoãn xuất cảnh","Tra cứu & đánh giá rủi ro","Khác"]'::jsonb,
  'Lựa chọn "Nhu cầu hỗ trợ" trong form trang chủ'
),
(
  'partner_form_options',
  '["Dịch vụ thuế / pháp lý / kiểm toán","Quảng cáo / banner","Quản trị tài sản (Wealth Management)","Vay tài chính doanh nghiệp","Khác"]'::jsonb,
  'Lựa chọn "Hình thức hợp tác" trong form trang Hợp tác'
),
(
  'app_info',
  '{"ios_url":"","android_url":"","launch_note":"App sẽ ra mắt Q1/2027.","intro":"Quét mã QR để tải app theo dõi nợ thuế & BHXH — tương thích iOS & Android."}'::jsonb,
  'Thông tin trong hộp thoại Tải app. Để trống ios_url/android_url thì nút hiện trạng thái sắp ra mắt'
),
(
  'consult_note',
  '{"lead_time":"2 giờ làm việc","channel":"Zalo"}'::jsonb,
  'Cam kết thời gian phản hồi trong hộp thoại Đặt lịch tư vấn'
)
on conflict (key) do nothing;
