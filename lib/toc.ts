import { htmlToText } from '@/lib/sanitize';

/**
 * Mục lục tự động cho bài viết.
 *
 * Cờ "hiển thị mục lục" được lưu ngay trong nội dung bài bằng một thẻ đánh dấu
 * rỗng ở đầu bài (không cần thêm cột trong database). Thẻ này không có chữ nên
 * vô hình, và được gỡ ra khi hiển thị.
 */

export const TOC_MARKER = '<div data-toc="1"></div>';

const TOC_MARKER_RE = /^\s*<div data-toc="1">\s*<\/div>/i;

export type TocItem = { id: string; level: number; text: string };

/** Bài có bật mục lục không */
export function wantsToc(body: string): boolean {
  return TOC_MARKER_RE.test(body ?? '');
}

/** Bỏ thẻ đánh dấu mục lục ở đầu bài (dùng khi nạp bài vào trình soạn thảo để sửa) */
export function stripTocMarker(body: string): string {
  return (body ?? '').replace(TOC_MARKER_RE, '');
}

/**
 * Gỡ thẻ đánh dấu, gắn id cho các tiêu đề H1–H3 và trả về danh sách mục lục.
 * Chỉ tạo mục lục khi bài bật cờ và có từ 2 tiêu đề trở lên.
 */
export function prepareArticleHtml(body: string): { html: string; toc: TocItem[] } {
  const source = body ?? '';
  if (!wantsToc(source)) return { html: source, toc: [] };

  let html = source.replace(TOC_MARKER_RE, '');
  const toc: TocItem[] = [];

  html = html.replace(/<h([1-3])(\s[^>]*)?>([\s\S]*?)<\/h\1>/gi, (match, level, attrs, inner) => {
    const text = htmlToText(String(inner));
    if (!text) return match;
    const id = `muc-${toc.length + 1}`;
    toc.push({ id, level: Number(level), text });
    // bỏ id cũ nếu có để không trùng
    const cleaned = String(attrs ?? '').replace(/\sid\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i, '');
    return `<h${level}${cleaned} id="${id}">${inner}</h${level}>`;
  });

  return { html, toc: toc.length >= 2 ? toc : [] };
}
