/**
 * Tạo tài khoản quản trị trong bảng admin_users của Supabase.
 *
 * Cách dùng:
 *   node scripts/create-admin.mjs <tên đăng nhập> <mật khẩu> [admin|editor]
 * Ví dụ:
 *   node scripts/create-admin.mjs admin tracuu2026 admin
 *   node scripts/create-admin.mjs editor01 editor2026 editor
 *
 * Yêu cầu: .env.local đã có NEXT_PUBLIC_SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

function loadEnv() {
  const file = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(file)) return {};
  const out = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq < 0) continue;
    out[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return out;
}

const env = { ...loadEnv(), ...process.env };
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const table = env.SUPABASE_TABLE_ADMIN_USERS || 'tc_admin_users';

if (!table.startsWith('tc_')) {
  console.error(`Bảng "${table}" không hợp lệ: bảng của tracuu phải bắt đầu bằng "tc_" (tên không tiền tố là bảng của nothue).`);
  process.exit(1);
}

const [username, password, roleArg] = process.argv.slice(2);
const role = roleArg === 'admin' ? 'admin' : 'editor';

if (!username || !password) {
  console.error('Thiếu tham số.\nDùng: node scripts/create-admin.mjs <tên đăng nhập> <mật khẩu> [admin|editor]');
  process.exit(1);
}
if (!url || !key) {
  console.error('Chưa có NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trong .env.local');
  process.exit(1);
}
if (password.length < 8) {
  console.error('Mật khẩu phải từ 8 ký tự.');
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false } });
const password_hash = await bcrypt.hash(password, 10);
const label = role === 'admin' ? 'Quản trị viên' : 'Biên tập viên';

const { data, error } = await sb
  .from(table)
  .upsert(
    { username: username.toLowerCase(), password_hash, role, label, is_active: true },
    { onConflict: 'username' },
  )
  .select('id,username,role')
  .single();

if (error) {
  console.error('Lỗi:', error.message);
  process.exit(1);
}
console.log(`✓ Đã tạo/cập nhật tài khoản: ${data.username} (${data.role})`);
