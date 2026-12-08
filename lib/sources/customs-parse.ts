/**
 * Đọc thông tin từ tiêu đề và nội dung thông báo tạm hoãn xuất cảnh của Hải quan.
 * Thông báo viết tay nên không theo một mẫu duy nhất: chỗ nào không chắc thì để trống
 * để người quản trị mở bản gốc kiểm tra, không đoán.
 *
 * Cố ý KHÔNG lấy số CMND/CCCD, ngày sinh đầy đủ và nơi cư trú; chỉ giữ năm sinh.
 */
import type { NoticeKind } from './types';

const strip = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

export function noticeKind(title: string): NoticeKind {
  const t = strip(title);
  if (!t.includes('hoan xuat canh')) return 'khac';
  if (/(huy bo|huy viec|huy tam hoan|cham dut)/.test(t)) return 'huy';
  if (t.includes('gia han')) return 'giahan';
  if (/(^|\s)se(\s)/.test(t)) return 'canhbao';
  return 'hoan';
}

// Một "từ" trong tên người: bắt đầu bằng chữ hoa (kể cả tên viết hoa toàn bộ)
const WORD = "\\p{Lu}[\\p{L}'’]*";
const NAME = `(${WORD}(?:,?\\s+${WORD}){1,5})`;
const HONORIFIC = '(?:Ông/Bà|ông/bà|Ông|ông|Bà|bà)';

const NOT_A_NAME = /^(cong|cty|doanh|chi nhanh|ho kinh|thong bao|nguoi)/;

function cleanName(raw: string): string {
  const name = raw.replace(/\s+/g, ' ').trim();
  if (!name || NOT_A_NAME.test(strip(name))) return '';
  return name;
}

export function nameFromTitle(title: string): string {
  // "ông A và B": hai người trong một thông báo, không tự tách để tránh sai
  if (new RegExp(`${HONORIFIC}:?\\s+${NAME}\\s+và\\s`, 'u').test(title)) return '';
  const byHonorific = new RegExp(`${HONORIFIC}\\s*:?\\s+${NAME}`, 'u').exec(title);
  if (byHonorific) return cleanName(byHonorific[1].replace(/\s+(Công|CÔNG|Giám|Là)(\s.*)?$/u, ''));
  // "TB tạm hoãn xuất cảnh Lê Ngọc An là ..."
  const afterVerb = new RegExp(`xuất cảnh\\s+(?:đối với\\s*:?\\s*)?${NAME}\\s+(?:là|-|,)`, 'u').exec(title);
  return afterVerb ? cleanName(afterVerb[1]) : '';
}

export function companyFromText(text: string): string {
  const m =
    /((?:Công ty|CÔNG TY|Công Ty|Doanh nghiệp tư nhân|DOANH NGHIỆP TƯ NHÂN|Chi nhánh)[^;\n]*?)(?=\s*(?:;|,?\s*MST|,?\s*mã số thuế|đang nợ|$))/imu.exec(
      text,
    );
  return m ? m[1].replace(/\s+/g, ' ').replace(/[\s,.-]+$/, '').slice(0, 200) : '';
}

export function mstFromText(text: string): string {
  const m = /(?:MST|mã số thuế)\s*:?\s*(\d{10}(?:\s*-\s*\d{3})?)/iu.exec(text);
  return m ? m[1].replace(/\D/g, '') : '';
}

/** Thông tin lấy thêm từ toàn văn (khi trang chi tiết có đăng) */
export function detailFromBody(body: string): { name: string; birthYear: string; amount: number } {
  const name = new RegExp(
    `[Tt]ạm hoãn xuất cảnh đối với\\s*:\\s*(?:Ông/Bà|Ông|Bà)\\s*(?:\\([^)]*\\))?\\s*:?\\s*${NAME}`,
    'u',
  ).exec(body);
  const birth = /(?:Ngày(?:,)? tháng(?:,)? năm sinh|Sinh ngày|Năm sinh)\s*:?\s*(?:\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*)?((?:19|20)\d{2})/iu.exec(body);
  const money = /(?:số tiền (?:thuế )?nợ|tiền thuế nợ)[^:]{0,200}?:\s*([\d.]{4,})\s*(?:đồng|VNĐ|VND)/iu.exec(body);
  return {
    name: name ? cleanName(name[1]) : '',
    birthYear: birth ? birth[1] : '',
    amount: money ? Number(money[1].replace(/\./g, '')) || 0 : 0,
  };
}
