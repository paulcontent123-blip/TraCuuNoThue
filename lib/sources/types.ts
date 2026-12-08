/** Kiểu dữ liệu dùng chung cho chức năng lấy dữ liệu từ nguồn công bố (client + server) */

export type NoticeKind = 'hoan' | 'giahan' | 'canhbao' | 'huy' | 'khac';

export const NOTICE_LABELS: Record<NoticeKind, string> = {
  hoan: 'Tạm hoãn',
  giahan: 'Gia hạn',
  canhbao: 'Sẽ áp dụng',
  huy: 'Huỷ bỏ',
  khac: 'Khác',
};

/** Một thông báo trên cổng Hải quan */
export type CustomsNotice = {
  id: string;
  number: string;
  agency: string;
  /** yyyy-mm-dd */
  date: string;
  title: string;
  kind: NoticeKind;
  name: string;
  birthYear: string;
  company: string;
  mst: string;
  amount: number;
  effectiveFrom: string;
  /** Đã mở trang chi tiết để bổ sung thông tin */
  detailed: boolean;
  url: string;
  /** Đã có trong dữ liệu tra cứu */
  imported: boolean;
};

export type BhxhRow = {
  stt: number;
  agency: string;
  name: string;
  address: string;
  workers: number;
  months: number;
  amount: number;
};
