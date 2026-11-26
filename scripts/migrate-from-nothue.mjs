/**
 * Chuyển dữ liệu từ các bảng cũ của nothue sang bộ bảng tc_* của tracuu.
 *
 * Bảng cũ được GIỮ NGUYÊN, script chỉ đọc chứ không sửa/xoá gì.
 *
 * Nguồn → đích:
 *   tax_debts + businesses  → tc_tax_debts   (ghép tên/địa chỉ từ businesses)
 *   bhxh_debts              → tc_bhxh_debts  (chỉ khi --bhxh, xem ghi chú bên dưới)
 *   posts                   → tc_articles    (map danh mục theo từ khoá tiêu đề)
 *   contact_requests        → tc_leads
 *
 * Cách dùng:
 *   node scripts/migrate-from-nothue.mjs            # xem trước, không ghi gì
 *   node scripts/migrate-from-nothue.mjs --apply    # thực sự ghi dữ liệu
 *   node scripts/migrate-from-nothue.mjs --apply --bhxh   # chuyển cả bhxh_debts
 *   node scripts/migrate-from-nothue.mjs --apply --force   # chấp nhận ghi đè lên bảng đã có dữ liệu
 *   node scripts/migrate-from-nothue.mjs --apply --period "T9/2026"
 *
 * Ghi chú về bhxh_debts: bảng này trùng hệt tax_debts (cùng 399 MST, cùng số
 * tiền, cùng số tháng — cùng nguồn danh_sach_400.csv) và thiếu số lao động,
 * cơ quan quản lý. Mặc định script BỎ QUA, chỉ chuyển khi truyền --bhxh.
 */
import fs from 'node:fs';

// ---------- đọc .env.local ----------
const env = {};
for (const line of fs.readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i > 0) env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}
const URL_BASE = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_BASE || !KEY) {
  console.error('Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local');
  process.exit(1);
}
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const WITH_BHXH = args.includes('--bhxh');
const FORCE = args.includes('--force');
const periodArg = args.indexOf('--period');
const FORCED_PERIOD = periodArg >= 0 ? args[periodArg + 1] : null;

const T = {
  tax: env.SUPABASE_TABLE_TAX_DEBTS || 'tc_tax_debts',
  bhxh: env.SUPABASE_TABLE_BHXH_DEBTS || 'tc_bhxh_debts',
  articles: env.SUPABASE_TABLE_ARTICLES || 'tc_articles',
  leads: env.SUPABASE_TABLE_LEADS || 'tc_leads',
};

// ---------- tiện ích ----------
/** Giống hệt normalize() trong lib/format.ts để tìm kiếm không dấu khớp nhau */
function normalize(s) {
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

/** Excel hay làm mất số 0 đầu của MST — bù lại cho đủ 10 hoặc 13 số */
function padMst(mst) {
  const digits = String(mst ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 9) return '0' + digits;
  if (digits.length === 12) return '0' + digits;
  return digits;
}

/** 2026-09-22 → T9/2026 */
function periodFromDate(value) {
  if (FORCED_PERIOD) return FORCED_PERIOD;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Không rõ';
  return 'T' + (d.getMonth() + 1) + '/' + d.getFullYear();
}

function htmlToText(html) {
  return String(html ?? '')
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

/** Map danh mục tự do của WordPress về 4 danh mục của tracuu */
function mapCategory(title, category) {
  const hay = normalize(title + ' ' + (category ?? ''));
  if (/\bxuat canh\b/.test(hay)) return 'xuatcanh';
  if (/bao hiem xa hoi|bhxh/.test(hay)) return 'bhxh';
  if (/\bthue\b/.test(hay)) return 'thue';
  return 'phapluat';
}

const TAGS = { thue: 'Thuế', bhxh: 'BHXH', xuatcanh: 'Xuất cảnh', phapluat: 'Pháp luật' };

async function getAll(path) {
  const out = [];
  const size = 1000;
  for (let from = 0; ; from += size) {
    const res = await fetch(`${URL_BASE}/rest/v1/${path}`, {
      headers: { ...H, Range: `${from}-${from + size - 1}` },
    });
    if (!res.ok) throw new Error(`Đọc ${path} lỗi ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const rows = await res.json();
    out.push(...rows);
    if (rows.length < size) break;
  }
  return out;
}

async function insertChunks(table, rows) {
  let done = 0;
  const size = 500;
  for (let i = 0; i < rows.length; i += size) {
    const chunk = rows.slice(i, i + size);
    const res = await fetch(`${URL_BASE}/rest/v1/${table}`, {
      method: 'POST',
      headers: { ...H, Prefer: 'return=minimal,resolution=merge-duplicates' },
      body: JSON.stringify(chunk),
    });
    if (!res.ok) throw new Error(`Ghi ${table} lỗi ${res.status}: ${(await res.text()).slice(0, 300)}`);
    done += chunk.length;
    process.stdout.write(`\r   ghi ${table}: ${done}/${rows.length}`);
  }
  if (rows.length) process.stdout.write('\n');
  return done;
}

async function countOf(table) {
  const res = await fetch(`${URL_BASE}/rest/v1/${table}?select=id&limit=1`, {
    headers: { ...H, Prefer: 'count=exact', Range: '0-0' },
  });
  if (!res.ok) return null;
  return Number((res.headers.get('content-range') || '/0').split('/')[1]);
}

// ================= 1. Nợ thuế =================
async function buildTax() {
  const [debts, businesses] = await Promise.all([
    getAll('tax_debts?select=mst,debt_amount,period,data_date,business_id,raw_data&order=debt_amount.desc'),
    getAll('businesses?select=id,mst,name,address'),
  ]);
  const byId = new Map(businesses.map((b) => [b.id, b]));
  const byMst = new Map(businesses.map((b) => [padMst(b.mst), b]));

  const rows = [];
  const skipped = [];
  for (const d of debts) {
    const biz = byId.get(d.business_id) || byMst.get(padMst(d.mst));
    const raw = d.raw_data || {};
    const name = biz?.name || raw.company || '';
    const address = biz?.address || raw.address || null;
    const mst = padMst(d.mst || biz?.mst);
    if (!name || !mst) {
      skipped.push(d.mst);
      continue;
    }
    rows.push({
      mst,
      name,
      address,
      amount: Number(d.debt_amount || 0),
      period: periodFromDate(d.data_date),
      source: 'Nhập từ nothue',
      search_text: normalize(name + ' ' + mst),
    });
  }
  return { rows, skipped };
}

// ================= 2. Nợ BHXH =================
async function buildBhxh() {
  const debts = await getAll('bhxh_debts?select=mst,company,address,money,months,data_date&order=money.desc');
  return debts
    .filter((d) => d.company)
    .map((d) => ({
      name: d.company,
      address: d.address || null,
      amount: Number(d.money || 0),
      workers: 0,
      months: Number(d.months || 0),
      agency: null,
      period: periodFromDate(d.data_date),
      search_text: normalize(d.company),
    }));
}

// ================= 3. Bài viết =================
async function buildArticles() {
  const posts = await getAll('posts?select=title,slug,excerpt,content,category,author_name,status,created_at&order=created_at.desc');
  return posts
    .filter((p) => p.title)
    .map((p) => {
      const cat = mapCategory(p.title, p.category);
      const excerpt = htmlToText(p.excerpt || p.content).slice(0, 300);
      return {
        category: cat,
        tag: TAGS[cat],
        title: p.title.trim(),
        slug: (p.slug || normalize(p.title).replace(/\s+/g, '-')).slice(0, 110),
        excerpt,
        body: p.content || '',
        published_at: (p.created_at || new Date().toISOString()).slice(0, 10),
        is_published: p.status !== 'draft',
        created_by: p.author_name || 'nothue',
      };
    });
}

// ================= 4. Leads =================
async function buildLeads() {
  const reqs = await getAll('contact_requests?select=fullname,phone,email,message,ip,status,created_at&order=created_at.desc');
  const statusMap = { new: 'new', read: 'read', done: 'done', contacted: 'read', closed: 'done' };
  return reqs
    .filter((r) => r.fullname && r.phone)
    .map((r) => ({
      source: 'home',
      name: r.fullname,
      phone: r.phone,
      email: r.email || null,
      company: null,
      need: null,
      message: r.message || null,
      status: statusMap[r.status] || 'new',
      ip: r.ip || null,
      created_at: r.created_at,
    }));
}

// ================= chạy =================
console.log(APPLY ? '>>> CHẾ ĐỘ GHI DỮ LIỆU\n' : '>>> CHẾ ĐỘ XEM TRƯỚC (thêm --apply để ghi thật)\n');

const tax = await buildTax();
const articles = await buildArticles();
const leads = await buildLeads();
const bhxh = WITH_BHXH ? await buildBhxh() : [];

console.log('Nợ thuế   : ' + tax.rows.length + ' dòng' + (tax.skipped.length ? ` (bỏ ${tax.skipped.length} dòng thiếu tên/MST)` : ''));
if (tax.rows[0]) console.log('   ví dụ  :', JSON.stringify(tax.rows[0]));
console.log('Bài viết  : ' + articles.length + ' bài');
const catCount = {};
for (const a of articles) catCount[a.category] = (catCount[a.category] || 0) + 1;
console.log('   danh mục:', JSON.stringify(catCount));
console.log('Leads     : ' + leads.length + ' dòng');
console.log('Nợ BHXH   : ' + (WITH_BHXH ? bhxh.length + ' dòng' : 'bỏ qua (thêm --bhxh nếu muốn chuyển)'));

if (!APPLY) {
  console.log('\nChưa ghi gì. Chạy lại với --apply để thực sự chuyển dữ liệu.');
  process.exit(0);
}

// Chặn chạy lại nhầm: bảng đích đã có dữ liệu thì dừng, vì tc_leads và
// tc_bhxh_debts không có khoá duy nhất nên chạy lần hai sẽ nhân đôi bản ghi.
const targets = [
  ['Nợ thuế', T.tax, tax.rows.length],
  ['Bài viết', T.articles, articles.length],
  ['Leads', T.leads, leads.length],
  ...(WITH_BHXH ? [['Nợ BHXH', T.bhxh, bhxh.length]] : []),
].filter((t) => t[2] > 0);

const nonEmpty = [];
for (const [label, table] of targets) {
  const n = await countOf(table);
  if (n) nonEmpty.push(`${label} (${table}): ${n} dòng`);
}
if (nonEmpty.length && !FORCE) {
  console.error('\nDỪNG LẠI — các bảng đích đã có dữ liệu:');
  for (const line of nonEmpty) console.error('   ' + line);
  console.error(
    '\nChạy lại sẽ nhân đôi bản ghi (tc_leads và tc_bhxh_debts không có khoá duy nhất).' +
      '\nNếu chắc chắn muốn ghi tiếp, thêm --force.',
  );
  process.exit(1);
}

console.log('\nĐang ghi...');
await insertChunks(T.tax, tax.rows);
await insertChunks(T.articles, articles);
await insertChunks(T.leads, leads);
if (WITH_BHXH) await insertChunks(T.bhxh, bhxh);

console.log('\n--- Số dòng sau khi chuyển ---');
for (const [label, table] of [['Nợ thuế', T.tax], ['Nợ BHXH', T.bhxh], ['Bài viết', T.articles], ['Leads', T.leads]]) {
  console.log(String(label).padEnd(10), table.padEnd(20), await countOf(table));
}
console.log('\nXong. Bảng cũ của nothue không bị thay đổi.');
