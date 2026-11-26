/**
 * Đẩy các file trong supabase/migrations lên project Supabase.
 *
 *   npm run db:push            # chạy thật
 *   npm run db:push -- --dry-run   # chỉ xem sẽ chạy file nào
 *
 * Ưu tiên dùng SUPABASE_DB_URL trong .env.local (chuỗi kết nối Session pooler,
 * chạy được trên mạng chỉ có IPv4). Nếu không có thì dùng project ref lấy từ
 * NEXT_PUBLIC_SUPABASE_URL — cách này cần mạng hỗ trợ IPv6.
 *
 * Lấy chuỗi kết nối: Supabase Dashboard → nút Connect (trên cùng) →
 * tab "Session pooler" → copy URI → thay [YOUR-PASSWORD] bằng mật khẩu database.
 */
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const envFile = new URL('../.env.local', import.meta.url);
if (!fs.existsSync(envFile)) {
  console.error('Không tìm thấy .env.local');
  process.exit(1);
}
const env = {};
for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith('#')) continue;
  const i = t.indexOf('=');
  if (i > 0) env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}
const url = env.NEXT_PUBLIC_SUPABASE_URL || '';
const ref = url.replace(/^https?:\/\//, '').split('.')[0];
if (!ref) {
  console.error('Không đọc được project ref từ NEXT_PUBLIC_SUPABASE_URL trong .env.local');
  process.exit(1);
}

const extra = process.argv.slice(2);
console.log(`→ Đẩy migrations lên project ${ref}\n`);
const res = spawnSync('npx', ['--yes', 'supabase@3.2.0', 'db', 'push', `--remote=${ref}`, ...extra], {
  stdio: 'inherit',
  shell: true,
});
process.exit(res.status ?? 1);
