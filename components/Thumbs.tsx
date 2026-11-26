/** Ảnh minh hoạ SVG cho bài viết — port nguyên ART_THUMBS từ mockup */
import type { ArticleCategory } from '@/lib/types';

function ThueThumb() {
  return (
    <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="14" y="12" width="40" height="52" rx="6" fill="var(--a-bg)" stroke="var(--a)" strokeWidth="1.5" />
      <rect x="22" y="24" width="24" height="3" rx="1.5" fill="var(--a)" opacity=".7" />
      <rect x="22" y="32" width="18" height="3" rx="1.5" fill="var(--a)" opacity=".5" />
      <rect x="22" y="40" width="20" height="3" rx="1.5" fill="var(--a)" opacity=".5" />
      <circle cx="58" cy="54" r="12" fill="var(--a)" opacity=".15" />
      <path d="M53 54h10M58 49v10" stroke="var(--a)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function BhxhThumb() {
  return (
    <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M40 16 C40 16 20 26 20 42 C20 54 29 62 40 66 C51 62 60 54 60 42 C60 26 40 16 40 16Z"
        fill="var(--teal)"
        opacity=".12"
        stroke="var(--teal)"
        strokeWidth="1.5"
      />
      <path d="M32 40 l6 6 l12-12" stroke="var(--teal)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="40" cy="40" r="2" fill="none" />
    </svg>
  );
}

function XuatCanhThumb() {
  return (
    <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M14 54 L28 40 L38 46 L52 26 L66 26"
        stroke="var(--a)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity=".3"
      />
      <path d="M44 18 L62 26 L44 34 L44 18Z" fill="var(--a)" opacity=".7" />
      <path d="M44 26 L18 26" stroke="var(--a)" strokeWidth="2" strokeLinecap="round" opacity=".5" />
      <circle cx="30" cy="58" r="4" fill="var(--red)" opacity=".5" />
      <path d="M27 58 h6 M30 55 v6" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function PhapLuatThumb() {
  return (
    <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M40 14 L48 32 L40 30 L32 32 Z" fill="var(--amber)" opacity=".6" />
      <line x1="40" y1="30" x2="40" y2="60" stroke="var(--amber)" strokeWidth="2" strokeLinecap="round" opacity=".7" />
      <path
        d="M24 44 C24 38 32 36 40 38 C48 36 56 38 56 44 C56 50 48 52 40 52 C32 52 24 50 24 44Z"
        fill="none"
        stroke="var(--amber)"
        strokeWidth="1.5"
        opacity=".5"
      />
      <rect x="24" y="60" width="32" height="4" rx="2" fill="var(--amber)" opacity=".4" />
    </svg>
  );
}

export function Thumb({ cat }: { cat: ArticleCategory | string }) {
  if (cat === 'bhxh') return <BhxhThumb />;
  if (cat === 'xuatcanh') return <XuatCanhThumb />;
  if (cat === 'phapluat') return <PhapLuatThumb />;
  return <ThueThumb />;
}
