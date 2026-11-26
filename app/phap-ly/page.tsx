import type { Metadata } from 'next';
import PhapLyClient from '@/components/phaply/PhapLyClient';
import { getArticles } from '@/lib/data/articles';
import type { Article } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Thông tin pháp lý',
  description: 'Văn bản, thông tư và quy định mới nhất về thuế, BHXH và xuất cảnh.',
};

export const revalidate = 300;

export default async function PhapLyPage() {
  let articles: Article[] = [];
  try {
    articles = await getArticles(100);
  } catch {
    // Không tải được bài viết: hiển thị trang rỗng thay vì dữ liệu giả
  }

  return (
    <div>
      <div className="page-header">
        <div className="ph-inner">
          <h2>Thông tin pháp lý</h2>
          <p>Văn bản, thông tư và quy định mới nhất về thuế, BHXH và xuất cảnh</p>
        </div>
      </div>
      <PhapLyClient articles={articles} />
    </div>
  );
}
