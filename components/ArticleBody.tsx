import { looksLikeHtml } from '@/lib/sanitize';

/**
 * Hiển thị nội dung bài viết: bài chuyển từ WordPress là HTML, bài đăng mới
 * trong panel quản trị là văn bản thuần. Nội dung đã được làm sạch ở
 * lib/data/articles.ts trước khi tới đây.
 */
export default function ArticleBody({ body, className = '' }: { body: string; className?: string }) {
  if (looksLikeHtml(body)) {
    return <div className={'article-html ' + className} dangerouslySetInnerHTML={{ __html: body }} />;
  }
  return <div className={'article-html plain ' + className}>{body}</div>;
}
