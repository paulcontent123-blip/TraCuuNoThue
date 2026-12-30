/**
 * Hằng số kỹ thuật của ứng dụng.
 *
 * Nội dung hiển thị trên web (tên thương hiệu, nguồn dữ liệu, danh sách đối
 * tác, dịch vụ, mô hình hợp tác, lựa chọn trong form) nằm trong database —
 * xem lib/data/site.ts.
 */

/** Số dòng mỗi trang của bảng tra cứu */
export const PAGE_SIZE = 25;

/** Bật/tắt mục tra cứu nợ BHXH */
export const BHXH_ENABLED: boolean = true;

/** MST 10 hoặc 13 số, CCCD 12 số */
export const TAX_ID_PATTERN = /^(\d{10}|\d{12}|\d{13})$/;

/** Nhãn danh mục bài viết — gắn với ràng buộc CHECK của cột category */
export const CATEGORY_LABELS: Record<string, string> = {
  thue: 'Quy định thuế',
  bhxh: 'Quy định BHXH',
  xuatcanh: 'Xuất cảnh',
  phapluat: 'Văn bản pháp luật',
};

/** Nhãn ngắn hiển thị trên thẻ bài viết */
export const CATEGORY_TAGS: Record<string, string> = {
  thue: 'Thuế',
  bhxh: 'BHXH',
  xuatcanh: 'Xuất cảnh',
  phapluat: 'Pháp luật',
};
