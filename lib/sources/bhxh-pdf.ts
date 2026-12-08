/**
 * Tách bảng "đơn vị chậm đóng" từ file PDF của BHXH TP.HCM.
 * Chạy ngay trên trình duyệt người quản trị (file hơn 20 MB, vượt giới hạn tải lên của máy chủ).
 *
 * Mỗi dòng của bảng được neo bằng ô STT nằm ở đáy dòng; các ô khác được xếp vào cột
 * theo toạ độ ngang.
 */
import type { BhxhRow } from './types';

export type PdfText = { str: string; x: number; y: number };

/** Ranh giới cột (đơn vị điểm PDF, khổ ngang 612) */
const COLS = [76, 150, 292, 440, 464, 496];

/** y của dòng tiêu đề bảng, nếu trang có */
export function headerY(items: PdfText[]): number | null {
  const h = items.find((i) => i.str.includes('Tên đơn vị'));
  return h ? h.y : null;
}

export function parseBhxhPage(items: PdfText[]): BhxhRow[] {
  const top = headerY(items);
  const body = items.filter((i) => i.str.trim() && (top === null || i.y < top - 8));
  const anchors = body.filter((i) => i.x < COLS[0] && /^\d[\d.]*$/.test(i.str.trim())).sort((a, b) => b.y - a.y);

  return anchors.map((anchor, index) => {
    const upper = index === 0 ? Infinity : anchors[index - 1].y - 3;
    const cells: PdfText[][] = [[], [], [], [], [], []];
    for (const item of body) {
      if (item === anchor || item.y < anchor.y - 3 || item.y >= upper || item.x < COLS[0]) continue;
      let col = 0;
      while (col < COLS.length - 1 && item.x >= COLS[col + 1]) col += 1;
      cells[col].push(item);
    }
    const [agency, name, address, workers, months, amount] = cells.map((c) =>
      c
        .sort((a, b) => b.y - a.y || a.x - b.x)
        .map((i) => i.str.trim())
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim(),
    );
    return {
      stt: Number(anchor.str.replace(/\D/g, '')),
      agency,
      name,
      address,
      workers: Number(workers.replace(/\D/g, '')) || 0,
      // "25,946" tháng: dấu phẩy là phần thập phân
      months: Math.floor(Number(months.replace(/\./g, '').replace(',', '.')) || 0),
      amount: Number(amount.replace(/\D/g, '')) || 0,
    };
  });
}
