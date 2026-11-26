import 'server-only';
import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import type { AdminRole, SessionUser } from '@/lib/types';

const COOKIE_NAME = 'tracuu_admin';
const MAX_AGE_SECONDS = 60 * 60 * 8; // 8 giờ

/** Độ dài tối thiểu của chuỗi bí mật ký cookie đăng nhập */
const MIN_SECRET_LENGTH = 24;

let warnedWeakSecret = false;

function secretKey(): Uint8Array {
  const raw = process.env.ADMIN_SESSION_SECRET ?? '';

  if (raw.length < MIN_SECRET_LENGTH) {
    // Chạy thật mà thiếu khoá thì phải dừng hẳn: nếu dùng khoá mặc định viết
    // sẵn trong mã nguồn, bất kỳ ai đọc được mã nguồn cũng tự ký được cookie
    // quản trị và chiếm toàn quyền.
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        `Thiếu biến môi trường ADMIN_SESSION_SECRET (tối thiểu ${MIN_SECRET_LENGTH} ký tự). ` +
          'Hãy đặt một chuỗi ngẫu nhiên dài trước khi chạy bản production.',
      );
    }
    if (!warnedWeakSecret) {
      warnedWeakSecret = true;
      console.warn(
        `[tracuu] ADMIN_SESSION_SECRET chưa đặt hoặc ngắn hơn ${MIN_SECRET_LENGTH} ký tự — ` +
          'đang dùng khoá tạm cho môi trường phát triển. Bản deploy sẽ không chạy nếu thiếu biến này.',
      );
    }
    return new TextEncoder().encode('tracuu-chi-dung-khi-phat-trien-khong-dung-that');
  }

  return new TextEncoder().encode(raw);
}

export async function createSession(user: SessionUser): Promise<void> {
  const token = await new SignJWT({
    sub: user.id,
    username: user.username,
    role: user.role,
    label: user.label,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS)
    .sign(secretKey());

  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return {
      id: String(payload.sub ?? ''),
      username: String(payload.username ?? ''),
      role: (payload.role as AdminRole) ?? 'editor',
      label: String(payload.label ?? ''),
    };
  } catch {
    return null;
  }
}

/** Dùng trong API route: trả về user hoặc null nếu chưa đăng nhập */
export async function requireSession(role?: AdminRole): Promise<SessionUser | null> {
  const user = await getSession();
  if (!user) return null;
  if (role === 'admin' && user.role !== 'admin') return null;
  return user;
}
