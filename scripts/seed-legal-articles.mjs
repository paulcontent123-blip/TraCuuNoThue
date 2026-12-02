/**
 * Nạp các bài ở mục Pháp lý theo ĐÚNG nội dung trong bản thiết kế design/tracuunothue.html
 * (8 bài: tiêu đề, danh mục, ngày, tóm tắt, nội dung, thứ tự hiển thị), vào bảng tc_articles.
 *
 * Dùng khi muốn đưa mục Pháp lý về trạng thái ban đầu của bản thiết kế để chỉnh sửa tiếp.
 *
 *   node scripts/seed-legal-articles.mjs            # xem trước, không ghi gì
 *   node scripts/seed-legal-articles.mjs --apply    # ghi thật
 *   node scripts/seed-legal-articles.mjs --apply --force   # ghi cả khi bảng đã có bài
 *                                                          (chỉ thêm bài chưa có, KHÔNG ghi đè bài đã sửa)
 *
 * Thứ tự hiển thị: web xếp bài theo thứ tự đăng (created_at, mới nhất ở trên) nên script gán
 * created_at lệch nhau 1 phút để bài id=1 của bản thiết kế đứng đầu, id=8 đứng cuối. Ngày hiển thị
 * (published_at) giữ đúng như bản thiết kế. Bài đăng mới sau này sẽ tự lên đầu.
 */
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const env = {};
for (const line of fs.readFileSync(new URL('.env.local', root), 'utf8').split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i > 0) env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}
const URL_BASE = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
const TABLE = env.SUPABASE_TABLE_ARTICLES || 'tc_articles';
if (!URL_BASE || !KEY) {
  console.error('Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local');
  process.exit(1);
}
if (!TABLE.startsWith('tc_')) {
  console.error(`Bảng "${TABLE}" không hợp lệ: bảng của tracuu phải bắt đầu bằng "tc_".`);
  process.exit(1);
}
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const FORCE = args.includes('--force');

// ---- đọc bài từ bản thiết kế ----
const html = fs.readFileSync(new URL('design/tracuunothue.html', root), 'utf8');
const from = html.indexOf('const TAX=[');
const to = html.indexOf('let _curPage');
if (from < 0 || to < 0) {
  console.error('Không đọc được dữ liệu trong design/tracuunothue.html');
  process.exit(1);
}
const { LEGAL_ARTICLES } = new Function(html.slice(from, to) + '; return { LEGAL_ARTICLES };')();

function normalize(s) {
  return (s || '')
    .toLowerCase()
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
const toIso = (dmy) => {
  const [dd, mm, yyyy] = dmy.split('/');
  return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
};

const now = Date.now();
const rows = LEGAL_ARTICLES.map((a, index) => ({
  category: a.cat,
  tag: a.tag,
  title: a.title,
  slug: normalize(a.title).replace(/\s+/g, '-').slice(0, 110),
  excerpt: a.excerpt,
  body: a.body,
  published_at: toIso(a.date),
  is_published: true,
  created_by: null,
  // id nhỏ → created_at mới hơn → đứng trên. Lệch 1 phút/bài để thứ tự không bị trùng.
  created_at: new Date(now - index * 60_000).toISOString(),
}));

console.log(APPLY ? '>>> CHẾ ĐỘ GHI\n' : '>>> CHẾ ĐỘ XEM TRƯỚC (thêm --apply để ghi thật)\n');
console.log(`Đọc được ${rows.length} bài từ bản thiết kế:`);
rows.forEach((r, i) => console.log(`  ${i + 1}. [${r.category.padEnd(8)}] ${r.published_at.split('-').reverse().join('/')}  ${r.title.slice(0, 64)}`));

// ---- kiểm tra bảng đích ----
const exist = await fetch(`${URL_BASE}/rest/v1/${TABLE}?select=slug`, { headers: H });
if (!exist.ok) {
  console.error(`\nKhông đọc được bảng ${TABLE}: HTTP ${exist.status}`);
  process.exit(1);
}
const existing = new Set((await exist.json()).map((r) => r.slug));
console.log(`\nBảng ${TABLE} hiện có ${existing.size} bài.`);

if (existing.size && !FORCE) {
  console.error('DỪNG LẠI — bảng đã có bài viết, chạy tiếp có thể làm lẫn với nội dung bạn đã sửa/đăng.');
  console.error('Nếu vẫn muốn thêm các bài còn thiếu, chạy lại với --force (không ghi đè bài đã có).');
  process.exit(1);
}

const toInsert = rows.filter((r) => !existing.has(r.slug));
console.log(`Sẽ thêm ${toInsert.length} bài${existing.size ? ` (bỏ qua ${rows.length - toInsert.length} bài đã có)` : ''}.`);

if (!APPLY) {
  console.log('\nChưa ghi gì. Chạy lại với --apply để ghi thật.');
  process.exit(0);
}
if (!toInsert.length) {
  console.log('Không có gì cần thêm.');
  process.exit(0);
}

const res = await fetch(`${URL_BASE}/rest/v1/${TABLE}`, {
  method: 'POST',
  headers: { ...H, Prefer: 'return=minimal' },
  body: JSON.stringify(toInsert),
});
if (!res.ok) {
  console.error(`Ghi lỗi ${res.status}: ${(await res.text()).slice(0, 300)}`);
  process.exit(1);
}
console.log(`\n✓ Đã ghi ${toInsert.length} bài vào ${TABLE}.`);
