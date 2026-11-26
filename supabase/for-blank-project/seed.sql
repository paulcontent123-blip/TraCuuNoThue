-- Seed dữ liệu mẫu (trích nguyên từ design/tracuunothue.html)
-- Chạy sau khi đã chạy migrations/0001_init.sql

-- 1. Nợ thuế (25 doanh nghiệp)
insert into public.tax_debts (mst, name, address, amount, period, source, search_text) values
  ('3500103104', 'Công ty Liên Doanh Vũng Tàu Paradise', 'Số 1 đường Thùy Vân, Phường 2, TP. Vũng Tàu', 2215019851390, 'T7/2026', 'Cục Thuế TP.HCM', 'cong ty lien doanh vung tau paradise 3500103104'),
  ('0303830539', 'Công ty TNHH Thương mại Vận tải và Du lịch Xuyên Việt Oil', '185/4 Cách Mạng Tháng Tám, Phường 5, Quận 3', 1978450220000, 'T7/2026', 'Cục Thuế TP.HCM', 'tnhh thuong mai van tai va du lich xuyen viet oil 0303830539'),
  ('0302492430', 'Công ty TNHH Xăng dầu Tây Nam S.W.P', '77 Trần Quốc Thảo, Quận 3', 580200000000, 'T7/2026', 'Cục Thuế TP.HCM', 'tnhh xang dau tay nam s w p 0302492430'),
  ('0300775575', 'Công ty Cổ phần Phát triển và Kinh doanh Nhà', '42 Trần Phú, Phường 4, Quận 5', 522100000000, 'T7/2026', 'Cục Thuế TP.HCM', 'cp phat trien va kinh doanh nha 0300775575'),
  ('0300581648', 'Công ty Cổ phần Vận tải Đường sắt Sài Gòn', '1 Nguyễn Thông, Phường 9, Quận 3', 314870000000, 'T7/2026', 'Cục Thuế TP.HCM', 'cp van tai duong sat sai gon 0300581648'),
  ('0303610901', 'Công ty TNHH Đầu tư Địa ốc Nova', '65 Trần Hưng Đạo, Quận 1', 289300000000, 'T7/2026', 'Cục Thuế TP.HCM', 'tnhh dau tu dia oc nova 0303610901'),
  ('0304188257', 'Công ty Cổ phần Địa ốc Sài Gòn Thương Tín', '231 Nguyễn Công Trứ, Quận 1', 245120000000, 'T7/2026', 'Cục Thuế TP.HCM', 'cp dia oc sai gon thuong tin 0304188257'),
  ('0302657322', 'Công ty TNHH Thương mại Dịch vụ Tân Hiệp Phát', '219 Bình Dương, Thành phố Thuận An, Bình Dương', 198740000000, 'T7/2026', 'Cục Thuế TP.HCM', 'tnhh thuong mai dich vu tan hiep phat 0302657322'),
  ('0305814683', 'Công ty Cổ phần Xây dựng và Kinh doanh Địa ốc Hòa Bình', '272 Cộng Hòa, Phường 13, Quận Tân Bình', 176540000000, 'T7/2026', 'Cục Thuế TP.HCM', 'cp xay dung va kinh doanh dia oc hoa binh 0305814683'),
  ('0301448469', 'Công ty TNHH Kinh doanh Tổng hợp Đông Nam', '56 Lý Thường Kiệt, Phường 7, Quận Tân Bình', 154300000000, 'T7/2026', 'Cục Thuế TP.HCM', 'tnhh kinh doanh tong hop dong nam 0301448469'),
  ('0300105035', 'Công ty Cổ phần Bất động sản Thế kỷ', '144 Đinh Tiên Hoàng, Phường 1, Quận Bình Thạnh', 139850000000, 'T7/2026', 'Cục Thuế TP.HCM', 'cp bat dong san the ky 0300105035'),
  ('0304208375', 'Công ty TNHH Sản xuất Thương mại Nhựa Long Thành', 'KCN Long Thành, Đồng Nai', 125670000000, 'T7/2026', 'Cục Thuế TP.HCM', 'tnhh san xuat thuong mai nhua long thanh 0304208375'),
  ('0301714508', 'Công ty Cổ phần Du lịch và Thương mại Sài Gòn', '23 Lê Lợi, Phường Bến Nghé, Quận 1', 118920000000, 'T7/2026', 'Cục Thuế TP.HCM', 'cp du lich va thuong mai sai gon 0301714508'),
  ('0305671248', 'Công ty TNHH Vận tải Biển và Dịch vụ Cảng Rồng Xanh', 'Cảng Cát Lái, Phường Thạnh Mỹ Lợi, TP. Thủ Đức', 108340000000, 'T7/2026', 'Cục Thuế TP.HCM', 'tnhh van tai bien va dich vu cang rong xanh 0305671248'),
  ('0302841526', 'Công ty Cổ phần Công nghệ và Phát triển Đô thị Việt', '8 Hoàng Minh Giám, Phường 9, Quận Phú Nhuận', 98520000000, 'T7/2026', 'Cục Thuế TP.HCM', 'cp cong nghe va phat trien do thi viet 0302841526'),
  ('0303975421', 'Công ty TNHH Đầu tư Xây dựng Thành Phố Xanh', '321 Điện Biên Phủ, Phường 15, Quận Bình Thạnh', 87640000000, 'T7/2026', 'Cục Thuế TP.HCM', 'tnhh dau tu xay dung thanh pho xanh 0303975421'),
  ('0304512890', 'Công ty Cổ phần Thực phẩm và Đồ uống Masan', '12 Nguyễn Đình Chiểu, Quận 1', 76320000000, 'T7/2026', 'Cục Thuế TP.HCM', 'cp thuc pham va do uong masan 0304512890'),
  ('0301258674', 'Công ty TNHH Khai thác Khoáng sản Miền Nam', '234 Tô Hiến Thành, Phường 15, Quận 10', 68910000000, 'T7/2026', 'Cục Thuế TP.HCM', 'tnhh khai thac khoang san mien nam 0301258674'),
  ('0305892341', 'Công ty Cổ phần Truyền thông và Giải trí Việt Nam', '456 Nguyễn Thị Minh Khai, Quận 3', 62480000000, 'T7/2026', 'Cục Thuế TP.HCM', 'cp truyen thong va giai tri viet nam 0305892341'),
  ('0303241567', 'Công ty TNHH Dịch vụ Tài chính và Bảo hiểm An Phát', '78 Trần Hưng Đạo, Phường Nguyễn Cư Trinh, Quận 1', 57230000000, 'T7/2026', 'Cục Thuế TP.HCM', 'tnhh dich vu tai chinh va bao hiem an phat 0303241567'),
  ('0304087632', 'Công ty Cổ phần Phân phối và Bán lẻ Việt Tiến', '159 Hai Bà Trưng, Phường 6, Quận 3', 48670000000, 'T7/2026', 'Cục Thuế TP.HCM', 'cp phan phoi va ban le viet tien 0304087632'),
  ('0302591804', 'Công ty TNHH Xây dựng và Trang trí Nội thất Đại Thành', '95 Phạm Văn Hai, Phường 3, Quận Tân Bình', 41320000000, 'T7/2026', 'Cục Thuế TP.HCM', 'tnhh xay dung va trang tri noi that dai thanh 0302591804'),
  ('0305127843', 'Công ty Cổ phần Năng lượng Xanh Sài Gòn', 'KCN Hiệp Phước, Huyện Nhà Bè', 35840000000, 'T7/2026', 'Cục Thuế TP.HCM', 'cp nang luong xanh sai gon 0305127843'),
  ('0301894562', 'Công ty TNHH Logistics và Giao nhận Toàn Cầu', 'Cảng ICD Trường Thọ, TP. Thủ Đức', 29150000000, 'T7/2026', 'Cục Thuế TP.HCM', 'tnhh logistics va giao nhan toan cau 0301894562'),
  ('0304762315', 'Công ty Cổ phần Quảng cáo và Truyền thông Đồng Tâm', '36 Nguyễn Văn Trỗi, Phường 15, Quận Phú Nhuận', 22780000000, 'T7/2026', 'Cục Thuế TP.HCM', 'cp quang cao va truyen thong dong tam 0304762315')
on conflict (mst, period) do nothing;

-- 2. Nợ BHXH (25 đơn vị)
insert into public.bhxh_debts (name, address, amount, workers, months, agency, period, search_text) values
  ('Công ty CP Tập đoàn Xây dựng Hòa Bình', '271 Hoàng Văn Thụ, Phường 1, Quận Tân Bình', 64395739209, 1158, 25, 'BHXH cơ sở Nhiêu Lộc', 'T3/2026', 'cong ty cp tap doan xay dung hoa binh'),
  ('Công ty CP Dịch vụ Bưu chính Viễn thông Sài Gòn', '125 Hai Bà Trưng, Quận 1', 41287650000, 892, 18, 'BHXH Quận 1', 'T3/2026', 'cong ty cp dich vu buu chinh vien thong sai gon'),
  ('Công ty TNHH Thương mại Dịch vụ Thiên Long', '36/4F Ung Văn Khiêm, Phường 25, Quận Bình Thạnh', 35124890000, 756, 14, 'BHXH Quận Bình Thạnh', 'T3/2026', 'tnhh thuong mai dich vu thien long'),
  ('Công ty Cổ phần Địa ốc Đất Lành', '188 Đinh Tiên Hoàng, Phường 1, Quận Bình Thạnh', 29876540000, 643, 20, 'BHXH TP. Thủ Đức', 'T3/2026', 'cp dia oc dat lanh'),
  ('Công ty TNHH Sản xuất Thương mại Việt Hưng', 'KCN Bình Chiểu, TP. Thủ Đức', 24512300000, 512, 11, 'BHXH TP. Thủ Đức', 'T3/2026', 'tnhh san xuat thuong mai viet hung'),
  ('Công ty Cổ phần Du lịch Khách sạn Kim Đô', '133 Nguyễn Huệ, Phường Bến Nghé, Quận 1', 21348760000, 428, 16, 'BHXH Quận 1', 'T3/2026', 'cp du lich khach san kim do'),
  ('Công ty TNHH Công nghệ Thông tin FPT Miền Nam', 'Số 3 Công Trường Lam Sơn, Quận 1', 18965430000, 867, 8, 'BHXH Quận 1', 'T3/2026', 'tnhh cong nghe thong tin fpt mien nam'),
  ('Công ty Cổ phần Bán lẻ Kỹ thuật số Việt Nam (Thế Giới Di Động)', '128 Trần Quang Khải, Quận 1', 17245680000, 2340, 5, 'BHXH Quận 1', 'T3/2026', 'cp ban le ky thuat so viet nam the gioi di dong'),
  ('Công ty TNHH Dệt may Việt Tiến', '7 Lê Thị Hồng Gấm, Quận 1', 15876900000, 1890, 6, 'BHXH Quận 1', 'T3/2026', 'tnhh det may viet tien'),
  ('Công ty Cổ phần Xây dựng Hạ tầng CII', 'Tòa nhà CII, 152 Điện Biên Phủ, Quận Bình Thạnh', 14329870000, 345, 12, 'BHXH Quận Bình Thạnh', 'T3/2026', 'cp xay dung ha tang cii'),
  ('Công ty TNHH Logistics Gemadept', '6 Lê Thánh Tôn, Phường Bến Nghé, Quận 1', 12875640000, 298, 9, 'BHXH Quận 1', 'T3/2026', 'tnhh logistics gemadept'),
  ('Công ty Cổ phần Thủy sản Hùng Vương', 'KCN Hiệp Phước, Huyện Nhà Bè', 11654320000, 1256, 7, 'BHXH Huyện Nhà Bè', 'T3/2026', 'cp thuy san hung vuong'),
  ('Công ty TNHH Nhà hàng Khách sạn Sofitel Sài Gòn', '17 Lê Duẩn, Phường Bến Nghé, Quận 1', 10987650000, 567, 13, 'BHXH Quận 1', 'T3/2026', 'tnhh nha hang khach san sofitel sai gon'),
  ('Công ty Cổ phần Phát triển Nhà Thủ Đức', '108 Đặng Văn Bi, TP. Thủ Đức', 9876540000, 234, 15, 'BHXH TP. Thủ Đức', 'T3/2026', 'cp phat trien nha thu duc'),
  ('Công ty TNHH Sản xuất Bao bì Việt Thái', 'KCN Tân Tạo, Quận Bình Tân', 8965430000, 678, 10, 'BHXH Quận Bình Tân', 'T3/2026', 'tnhh san xuat bao bi viet thai'),
  ('Công ty Cổ phần Cảng Bến Nghé', 'Số 2 Đường Tôn Đức Thắng, Quận 1', 8234560000, 456, 8, 'BHXH Quận 1', 'T3/2026', 'cp cang ben nghe'),
  ('Công ty TNHH Chế biến Thực phẩm Vissan', '420 Nơ Trang Long, Phường 13, Quận Bình Thạnh', 7654320000, 987, 6, 'BHXH Quận Bình Thạnh', 'T3/2026', 'tnhh che bien thuc pham vissan'),
  ('Công ty Cổ phần Môi trường Đô thị TP.HCM', '14 Hoa Lan, Phường 2, Quận Phú Nhuận', 6987650000, 1678, 4, 'BHXH Quận Phú Nhuận', 'T3/2026', 'cp moi truong do thi tp hcm'),
  ('Công ty TNHH May mặc Xuất khẩu Việt Hà', 'KCN Tân Bình, Quận Tân Phú', 6123450000, 1345, 5, 'BHXH Quận Tân Phú', 'T3/2026', 'tnhh may mac xuat khau viet ha'),
  ('Công ty Cổ phần Vật liệu Xây dựng SCG Việt Nam', 'KCN Hiệp Phước, Huyện Nhà Bè', 5678900000, 389, 9, 'BHXH Huyện Nhà Bè', 'T3/2026', 'cp vat lieu xay dung scg viet nam'),
  ('Công ty TNHH Siêu thị Co.opmart Việt Nam', '168 Nguyễn Đình Chiểu, Quận 3', 5234560000, 2156, 3, 'BHXH Quận 3', 'T3/2026', 'tnhh sieu thi co opmart viet nam'),
  ('Công ty Cổ phần Đầu tư Hạ tầng Kỹ thuật TP.HCM (CII)', 'Tòa nhà CII Tower, Quận Bình Thạnh', 4876540000, 198, 11, 'BHXH Quận Bình Thạnh', 'T3/2026', 'cp dau tu ha tang ky thuat tp hcm cii'),
  ('Công ty TNHH Thiết bị Y tế Medtronic Việt Nam', 'Tòa nhà Bitexco, Quận 1', 4321870000, 145, 8, 'BHXH Quận 1', 'T3/2026', 'tnhh thiet bi y te medtronic viet nam'),
  ('Công ty Cổ phần Giáo dục Trường Thịnh', '123 Lạc Long Quân, Phường 3, Quận 11', 3876540000, 267, 7, 'BHXH Quận 11', 'T3/2026', 'cp giao duc truong thinh'),
  ('Công ty TNHH Vận tải Hành khách Phương Trang', '272 Đề Thám, Phường Cô Giang, Quận 1', 3245670000, 543, 5, 'BHXH Quận 1', 'T3/2026', 'tnhh van tai hanh khach phuong trang');

-- 3. Cá nhân bị tạm hoãn / cấm xuất cảnh (12 người)
insert into public.exit_bans (full_name, birth_year, id_number, reason, authority, effective_from, search_text) values
  ('Nguyễn Văn Hùng', '1978', '025078001234', 'Nợ thuế cá nhân quá hạn 180 ngày, số tiền 2,4 tỷ đồng', 'Cục Thuế TP.HCM', '2026-01-15', 'nguyen van hung 025078001234'),
  ('Trần Thị Minh Châu', '1982', '079082003456', 'Đại diện pháp lý DN nợ BHXH 32 tháng', 'BHXH TP.HCM', '2026-02-20', 'tran thi minh chau 079082003456'),
  ('Lê Quốc Bảo', '1975', '001075004567', 'Nợ thuế GTGT và TNDN, tổng 8,7 tỷ đồng', 'Cục Thuế TP.HCM', '2026-03-05', 'le quoc bao 001075004567'),
  ('Phạm Thị Hương', '1985', '052085005678', 'Người đại diện theo pháp luật - nợ BHXH 28 tháng', 'BHXH Quận Bình Thạnh', '2026-03-12', 'pham thi huong 052085005678'),
  ('Hoàng Minh Tuấn', '1980', '031080006789', 'Trốn thuế doanh nghiệp cá thể, bị xử phạt vi phạm hành chính', 'Cục Thuế Quận 7', '2026-04-01', 'hoang minh tuan 031080006789'),
  ('Ngô Thị Lan Anh', '1990', '079090007890', 'Nợ tiền thuế xuất nhập khẩu, 4,1 tỷ đồng', 'Cục Hải quan TP.HCM', '2026-04-10', 'ngo thi lan anh 079090007890'),
  ('Vũ Đức Thắng', '1972', '025072008901', 'Nợ thuế đất, thuế nhà, nhiều kỳ liên tiếp', 'Chi cục Thuế Huyện Bình Chánh', '2026-04-22', 'vu duc thang 025072008901'),
  ('Đặng Thị Thu Hằng', '1988', '079088009012', 'Đại diện pháp lý - nợ BHXH và BHYT, 18 tháng', 'BHXH TP. Thủ Đức', '2026-05-05', 'dang thi thu hang 079088009012'),
  ('Bùi Văn Quang', '1976', '060076010123', 'Gian lận thuế, đang trong thời gian điều tra', 'Cục Thuế TP.HCM', '2026-05-18', 'bui van quang 060076010123'),
  ('Dương Thị Mỹ Linh', '1983', '079083011234', 'Nợ thuế thu nhập cá nhân, 1,8 tỷ đồng', 'Cục Thuế Quận 1', '2026-06-01', 'duong thi my linh 079083011234'),
  ('Trịnh Công Sơn', '1969', '025069012345', 'Chưa hoàn thành nghĩa vụ thuế khi giải thể doanh nghiệp', 'Cục Thuế Quận Tân Bình', '2026-06-15', 'trinh cong son 025069012345'),
  ('Lý Thị Kim Ngân', '1991', '079091013456', 'Nợ phí hải quan và thuế nhập khẩu hàng tiêu dùng', 'Cục Hải quan TP.HCM', '2026-06-25', 'ly thi kim ngan 079091013456');

-- 4. Bài viết pháp lý (8 bài)
insert into public.articles (category, tag, title, slug, excerpt, body, published_at, is_published) values
  ('thue', 'Thuế', 'Thông tư 80/2021/TT-BTC hướng dẫn thi hành Luật Quản lý thuế', 'thong-tu-80-2021-tt-btc-huong-dan-thi-hanh-luat-quan-ly-thue', 'Quy định mới về khai thuế, nộp thuế, hoàn thuế và xử lý vi phạm hành chính.', 'Bộ Tài chính ban hành Thông tư 80/2021/TT-BTC quy định chi tiết về khai thuế, nộp thuế, hoàn thuế và xử lý vi phạm hành chính về thuế. Doanh nghiệp cần cập nhật để đảm bảo tuân thủ đúng thời hạn nộp và khai báo.', '2026-07-15', true),
  ('xuatcanh', 'Xuất cảnh', 'Nghị định 126/2020/NĐ-CP: Điều kiện tạm hoãn xuất cảnh do nợ thuế', 'nghi-dinh-126-2020-nd-cp-dieu-kien-tam-hoan-xuat-canh-do-no-thue', 'Điều kiện và thủ tục tạm hoãn xuất cảnh với người có nợ thuế quá hạn.', 'Nghị định 126/2020/NĐ-CP quy định rõ đối tượng, điều kiện và thủ tục tạm hoãn xuất cảnh đối với cá nhân, đại diện doanh nghiệp có nợ thuế. Người có nợ thuế trên 10 triệu đồng quá 90 ngày có thể bị áp dụng biện pháp này.', '2026-06-08', true),
  ('bhxh', 'BHXH', 'Luật BHXH sửa đổi 2024: Quyền lợi người lao động khi doanh nghiệp nợ đóng', 'luat-bhxh-sua-doi-2024-quyen-loi-nguoi-lao-dong-khi-doanh-nghiep-no-dong', 'Luật BHXH 2024 bảo vệ người lao động tại doanh nghiệp nợ đóng bảo hiểm.', 'Luật Bảo hiểm xã hội sửa đổi 2024 tăng cường bảo vệ quyền lợi người lao động tại các doanh nghiệp nợ đóng BHXH. Nhà nước sẽ tạm thời chi trả chế độ hưu trí, ốm đau cho người lao động khi doanh nghiệp chưa thể nộp.', '2026-05-22', true),
  ('phapluat', 'Pháp luật', 'Hướng dẫn mới về miễn, giảm tiền chậm nộp thuế theo Điều 59 Luật QLT', 'huong-dan-moi-ve-mien-giam-tien-cham-nop-thue-theo-dieu-59-luat-qlt', 'Hướng dẫn áp dụng miễn, giảm tiền chậm nộp trong trường hợp bất khả kháng.', 'Cục Thuế TP.HCM ban hành công văn hướng dẫn áp dụng Điều 59 Luật Quản lý Thuế về miễn, giảm tiền chậm nộp trong trường hợp bất khả kháng. Doanh nghiệp gặp khó khăn do thiên tai, dịch bệnh có thể nộp đơn xin xét miễn giảm.', '2026-04-03', true),
  ('thue', 'Thuế', 'Danh sách doanh nghiệp nợ thuế T7/2026 – Cục Thuế TP.HCM', 'danh-sach-doanh-nghiep-no-thue-t7-2026-cuc-thue-tp-hcm', 'Cục Thuế TP.HCM công bố danh sách doanh nghiệp nợ thuế T7/2026.', 'Cục Thuế TP.HCM công bố danh sách 2.587 doanh nghiệp nợ thuế tính đến T7/2026, tổng số nợ gần 8.200 tỷ đồng. Top 10 doanh nghiệp nợ nhiều nhất có số nợ từ 200 tỷ trở lên.', '2026-08-01', true),
  ('bhxh', 'BHXH', 'Tình hình nợ BHXH T3/2026 tại TP.HCM: 1.847 đơn vị nợ 3.200 tỷ đồng', 'tinh-hinh-no-bhxh-t3-2026-tai-tp-hcm-1-847-don-vi-no-3-200-ty-dong', 'Báo cáo nợ BHXH quý I/2026: 1.847 đơn vị nợ 3.200 tỷ đồng.', 'BHXH TP.HCM công bố báo cáo quý I/2026, với 1.847 đơn vị sử dụng lao động đang nợ bảo hiểm xã hội, tổng số tiền nợ trên 3.200 tỷ đồng, ảnh hưởng đến quyền lợi của hơn 124.000 người lao động.', '2026-04-15', true),
  ('xuatcanh', 'Xuất cảnh', 'Quy trình xử lý khi bị tạm hoãn xuất cảnh do nợ thuế', 'quy-trinh-xu-ly-khi-bi-tam-hoan-xuat-canh-do-no-thue', 'Hướng dẫn từng bước xử lý khi bị tạm hoãn xuất cảnh do nợ thuế.', 'Bài viết hướng dẫn chi tiết các bước xử lý khi cá nhân hoặc đại diện doanh nghiệp bị tạm hoãn xuất cảnh: xác minh thông tin, nộp thuế hoặc đặt cọc đảm bảo, và thủ tục gỡ tạm hoãn khẩn cấp.', '2026-03-20', true),
  ('phapluat', 'Pháp luật', 'Tổng hợp văn bản pháp luật thuế, BHXH hiệu lực từ 2024-2026', 'tong-hop-van-ban-phap-luat-thue-bhxh-hieu-luc-tu-2024-2026', 'Danh sách văn bản pháp luật thuế và BHXH hiệu lực 2024-2026.', 'Tổng hợp đầy đủ các văn bản pháp luật về thuế và BHXH có hiệu lực từ năm 2024 đến 2026, bao gồm Luật, Nghị định, Thông tư và Công văn hướng dẫn quan trọng nhất mà doanh nghiệp cần nắm.', '2026-01-01', true)
on conflict (slug) do nothing;

-- 5. Tài khoản quản trị mặc định (mật khẩu giống mockup: tracuu2026 / editor2026)
-- Hash bcrypt được tạo bằng: npm run seed:admin  (hoặc script scripts/hash-password.mjs)
