/**
 * Làm sạch HTML của bài viết trước khi hiển thị.
 *
 * Bài viết do quản trị viên đăng hoặc chuyển từ WordPress của nothue sang nên
 * nội dung là nguồn tin cậy; hàm này là lớp phòng vệ thêm, loại bỏ thẻ và
 * thuộc tính có thể chạy mã trong trình duyệt.
 */

const BLOCK_TAGS = ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'link', 'meta', 'base', 'svg'];

export function sanitizeHtml(input: string): string {
  let html = input ?? '';

  // Bỏ hẳn thẻ nguy hiểm kèm nội dung bên trong
  for (const tag of BLOCK_TAGS) {
    html = html.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi'), '');
    html = html.replace(new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi'), '');
  }

  // Bỏ thuộc tính sự kiện onclick/onerror/...
  html = html.replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '');
  html = html.replace(/\son[a-z]+\s*=\s*'[^']*'/gi, '');
  html = html.replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '');

  // Bỏ href/src dạng javascript: và data: (trừ ảnh base64 thông thường)
  html = html.replace(/\s(href|src)\s*=\s*"(\s*javascript:|\s*data:(?!image\/))[^"]*"/gi, '');
  html = html.replace(/\s(href|src)\s*=\s*'(\s*javascript:|\s*data:(?!image\/))[^']*'/gi, '');

  // Bỏ comment điều kiện và srcdoc
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  html = html.replace(/\ssrcdoc\s*=\s*("[^"]*"|'[^']*')/gi, '');

  // Thuộc tính style chỉ giữ lại căn lề (text-align) mà trình soạn thảo tạo ra;
  // mọi khai báo khác (position, z-index, background...) bị loại để nội dung
  // không thể phủ lên giao diện trang.
  html = html.replace(/\sstyle\s*=\s*("([^"]*)"|'([^']*)')/gi, (_m, _q, dq, sq) => {
    const declarations = String(dq ?? sq ?? '');
    const align = /(?:^|;)\s*text-align\s*:\s*(left|center|right|justify)\s*(?:;|$)/i.exec(declarations);
    return align ? ` style="text-align:${align[1].toLowerCase()}"` : '';
  });

  return html.trim();
}

/** Nội dung có phải HTML không (bài cũ từ WordPress) hay chỉ là văn bản thuần */
export function looksLikeHtml(input: string): boolean {
  return /<(p|div|h[1-6]|ul|ol|li|table|img|a|br|strong|em|blockquote|figure)\b[^>]*>/i.test(input ?? '');
}

/** Rút nội dung HTML về văn bản thuần (dùng cho tóm tắt, thẻ meta) */
export function htmlToText(input: string): string {
  return (input ?? '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8220;|&#8221;|&quot;/g, '"')
    .replace(/&#8217;|&#8216;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&#8230;/g, '...')
    .replace(/\s+/g, ' ')
    .trim();
}
