'use client';

import { useEffect, useRef, useState } from 'react';

export const PAGE_SIZE = 50;

export const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();

export const money = (n: number) => n.toLocaleString('vi-VN');

/** Tập các dòng đã tick */
export function useSelection<K>() {
  const [selected, setSelected] = useState<Set<K>>(new Set());
  const toggle = (key: K) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const setMany = (keys: K[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const k of keys) {
        if (on) next.add(k);
        else next.delete(k);
      }
      return next;
    });
  return { selected, toggle, setMany, clear: () => setSelected(new Set()) };
}

/** Ô tick "chọn tất cả" các dòng khớp bộ lọc (mọi trang) */
export function CheckAll<K>({ keys, selected, onChange }: { keys: K[]; selected: Set<K>; onChange: (on: boolean) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const count = keys.reduce((n, k) => n + (selected.has(k) ? 1 : 0), 0);
  const all = keys.length > 0 && count === keys.length;
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = count > 0 && !all;
  }, [count, all]);
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label="Chọn tất cả dòng đang lọc"
      checked={all}
      disabled={!keys.length}
      onChange={(e) => onChange(e.target.checked)}
    />
  );
}

export function Pager({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages === 1) return null;
  return (
    <div className="src-pager">
      <button type="button" className="btn-mini" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        ← Trước
      </button>
      <span>
        Trang {page}/{pages}
      </span>
      <button type="button" className="btn-mini" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Sau →
      </button>
    </div>
  );
}
