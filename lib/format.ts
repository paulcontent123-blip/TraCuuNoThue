/** Chuẩn hoá & định dạng — port nguyên logic từ mockup tracuunothue.html */

export function normalize(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/công ty cổ phần|ctcp|cty cp|ct cp/g, 'cp')
    .replace(/công ty trách nhiệm hữu hạn|công ty tnhh|cty tnhh|cty th/g, 'tnhh')
    .replace(/chi nhánh/g, 'cn')
    .replace(/[àáạảãâầấậẩẫăằắặẳẵ]/g, 'a')
    .replace(/[èéẹẻẽêềếệểễ]/g, 'e')
    .replace(/[ìíịỉĩ]/g, 'i')
    .replace(/[òóọỏõôồốộổỗơờớợởỡ]/g, 'o')
    .replace(/[ùúụủũưừứựửữ]/g, 'u')
    .replace(/[ỳýỵỷỹ]/g, 'y')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchQuery(text: string, q: string): boolean {
  const nt = normalize(text);
  const nq = normalize(q);
  if (!nq) return true;
  return nq
    .split(' ')
    .filter(Boolean)
    .every((w) => nt.includes(w));
}

/** Rút gọn số tiền: 2.215 tỷ / 64.4 tỷ / 540 triệu */
export function fmt(n: number): string {
  const v = Number(n) || 0;
  if (v >= 1e12) return (v / 1e12).toFixed(3) + ' tỷ';
  if (v >= 1e9) return (v / 1e9).toFixed(1) + ' tỷ';
  return (v / 1e6).toFixed(0) + ' triệu';
}

/** Số tiền đầy đủ: 2.215.019.851.390 đ */
export function fmtVnd(n: number): string {
  return (Number(n) || 0).toLocaleString('vi-VN') + ' đ';
}

export function fmtNumber(n: number): string {
  return (Number(n) || 0).toLocaleString('vi-VN');
}

/** Khoảng thời gian tương đối: "2 giờ trước" */
export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  if (!then) return '';
  const diff = Date.now() - then;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'vừa xong';
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} ngày trước`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo} tháng trước`;
  return `${Math.floor(mo / 12)} năm trước`;
}

/** dd/mm/yyyy từ ISO date */
export function fmtDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const p = (x: number) => String(x).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Bỏ ký tự không phải số — dùng cho MST, CCCD, tiền */
export function digitsOnly(s: string): string {
  return (s || '').replace(/\D/g, '');
}

export function slugify(s: string): string {
  return normalize(s).replace(/\s+/g, '-').slice(0, 120);
}

export type LookupCode = { kind: 'empty' | 'cccd' | 'mst' | 'invalid'; code: string };

/** Phân loại chuỗi người dùng nhập: 12 số là CCCD (cá nhân), 10 hoặc 13 số là mã số thuế */
export function parseLookupCode(input: string): LookupCode {
  const raw = input.trim();
  if (!raw) return { kind: 'empty', code: '' };
  const code = /^[\d\s.-]+$/.test(raw) ? digitsOnly(raw) : '';
  if (code.length === 12) return { kind: 'cccd', code };
  if (code.length === 10 || code.length === 13) return { kind: 'mst', code };
  return { kind: 'invalid', code };
}
