import 'server-only';
import bcrypt from 'bcryptjs';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { TABLES } from '@/lib/supabase/env';
import type { AdminAccount, AdminRole, SessionUser } from '@/lib/types';

export const ROLE_LABELS: Record<AdminRole, string> = {
  admin: 'Quản trị viên',
  editor: 'Biên tập viên',
};

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

/** Xác thực tên đăng nhập + mật khẩu */
export async function verifyCredentials(
  username: string,
  password: string,
): Promise<SessionUser | null> {
  const user = (username || '').trim().toLowerCase();
  if (!user || !password) return null;

  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình Supabase nên không xác thực được tài khoản.');

  const { data, error } = await sb
    .from(TABLES.adminUsers)
    .select('id,username,password_hash,role,label,is_active')
    .eq('username', user)
    .maybeSingle();
  if (error || !data || !data.is_active) return null;

  const ok = await bcrypt.compare(password, data.password_hash ?? '');
  if (!ok) return null;

  await sb.from(TABLES.adminUsers).update({ last_login_at: new Date().toISOString() }).eq('id', data.id);

  const role = (data.role as AdminRole) ?? 'editor';
  return {
    id: String(data.id),
    username: data.username,
    role,
    label: data.label || ROLE_LABELS[role],
  };
}

export async function listAccounts(): Promise<AdminAccount[]> {
  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình Supabase nên không tải được danh sách tài khoản.');
  const { data, error } = await sb
    .from(TABLES.adminUsers)
    .select('id,username,role,label,is_active,created_at')
    .order('created_at', { ascending: true });
  if (error) throw new Error('Lỗi tải danh sách tài khoản: ' + error.message);
  return (data ?? []) as AdminAccount[];
}

export async function createAccount(input: {
  username: string;
  password: string;
  role: AdminRole;
}): Promise<AdminAccount> {
  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY nên không thể tạo tài khoản.');
  const username = input.username.trim().toLowerCase();
  if (username.length < 3) throw new Error('Tên đăng nhập tối thiểu 3 ký tự.');
  if (input.password.length < 8) throw new Error('Mật khẩu tối thiểu 8 ký tự.');

  const password_hash = await hashPassword(input.password);
  const { data, error } = await sb
    .from(TABLES.adminUsers)
    .insert({
      username,
      password_hash,
      role: input.role,
      label: ROLE_LABELS[input.role],
      is_active: true,
    })
    .select('id,username,role,label,is_active,created_at')
    .single();
  if (error) {
    if (error.code === '23505' || /duplicate/i.test(error.message)) {
      throw new Error('Tên đăng nhập đã tồn tại.');
    }
    throw new Error('Không tạo được tài khoản: ' + error.message);
  }
  return data as AdminAccount;
}

export async function setAccountActive(id: string, isActive: boolean): Promise<void> {
  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình Supabase.');
  const { error } = await sb.from(TABLES.adminUsers).update({ is_active: isActive }).eq('id', id);
  if (error) throw new Error('Không cập nhật được tài khoản: ' + error.message);
}

export async function deleteAccount(id: string): Promise<void> {
  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình Supabase.');
  const { error } = await sb.from(TABLES.adminUsers).delete().eq('id', id);
  if (error) throw new Error('Không xoá được tài khoản: ' + error.message);
}
