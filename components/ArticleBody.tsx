'use client';

import { looksLikeHtml } from '@/lib/sanitize';
import { prepareArticleHtml } from '@/lib/toc';

/**
 * Hiển thị nội dung bài viết: bài chuyển từ WordPress và bài soạn bằng trình
 * soạn thảo là HTML, bài cũ đăng dạng văn bản thuần thì giữ nguyên xuống dòng.
 * Nội dung đã được làm sạch ở lib/data/articles.ts trước khi tới đây.
 */
export default function ArticleBody({ body, className = '' }: { body: string; className?: string }) {
  if (!looksLikeHtml(body)) {
    return <div className={'article-html plain ' + className}>{body}</div>;
  }

  const { html, toc } = prepareArticleHtml(body);

  const jump = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      {toc.length ? (
        <div className="article-toc" role="navigation" aria-label="Mục lục">
          <div className="article-toc-title">Mục lục</div>
          <ol>
            {toc.map((item) => (
              <li key={item.id} className={'lv' + item.level}>
                <a href={'#' + item.id} onClick={(e) => jump(e, item.id)}>
                  {item.text}
                </a>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
      <div className={'article-html ' + className} dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}
