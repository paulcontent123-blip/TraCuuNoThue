import 'server-only';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { TABLES } from '@/lib/supabase/env';

/**
 * Đếm lượt truy cập theo khoá (thường là IP + loại hành động) để chống spam.
 *
 * Bộ đếm lưu trong database nên vẫn đúng khi web chạy nhiều tiến trình hoặc
 * nhiều máy chủ (Vercel, PM2 cluster...) và không mất khi restart.
 *
 * Nguyên tắc khi database lỗi: cho request đi tiếp (ưu tiên web chạy được),
 * chỉ ghi cảnh báo ra log.
 */

type Options = {
  /** Số lượt tối đa trong một cửa sổ thời gian */
  max: number;
  /** Độ dài cửa sổ, tính bằng giây */
  windowSeconds: number;
};

/** Bộ đếm dự phòng khi chưa cấu hình Supabase (chỉ dùng lúc phát triển) */
const memory = new Map<string, { hits: number; start: number }>();

function memoryHit(key: string, { max, windowSeconds }: Options): boolean {
  const now = Date.now();
  const cur = memory.get(key);
  if (!cur || now - cur.start > windowSeconds * 1000) {
    memory.set(key, { hits: 1, start: now });
    return false;
  }
  cur.hits += 1;
  // dọn các khoá đã hết hạn để Map không phình mãi
  if (memory.size > 500) {
    for (const [k, v] of memory) {
      if (now - v.start > windowSeconds * 1000) memory.delete(k);
    }
  }
  return cur.hits > max;
}

/** Trả về true nếu đã vượt giới hạn và cần chặn request */
export async function isRateLimited(key: string, options: Options): Promise<boolean> {
  const sb = supabaseAdmin();
  if (!sb) return memoryHit(key, options);

  const now = Date.now();
  const windowMs = options.windowSeconds * 1000;

  try {
    const { data, error } = await sb
      .from(TABLES.rateLimits)
      .select('key,hits,window_start')
      .eq('key', key)
      .maybeSingle();
    if (error) throw error;

    const startedAt = data ? new Date(data.window_start).getTime() : 0;
    const expired = !data || now - startedAt > windowMs;

    if (expired) {
      await sb
        .from(TABLES.rateLimits)
        .upsert({ key, hits: 1, window_start: new Date(now).toISOString() }, { onConflict: 'key' });
      return false;
    }

    const hits = Number(data.hits ?? 0) + 1;
    await sb.from(TABLES.rateLimits).update({ hits }).eq('key', key);
    return hits > options.max;
  } catch (e) {
    console.warn('[tracuu] Không đọc được bộ đếm chống spam, tạm dùng bộ đếm trong bộ nhớ:', e);
    return memoryHit(key, options);
  }
}

/** Xoá bộ đếm của một khoá, dùng khi đăng nhập thành công */
export async function clearRateLimit(key: string): Promise<void> {
  const sb = supabaseAdmin();
  if (!sb) {
    memory.delete(key);
    return;
  }
  try {
    await sb.from(TABLES.rateLimits).delete().eq('key', key);
  } catch {
    memory.delete(key);
  }
}

/** Lấy IP người gửi từ header của request */
export function ipFromHeaders(headers: Headers): string {
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'unknown';
}

export function clientIp(request: Request): string {
  return ipFromHeaders(request.headers);
}

export const LOOKUP_LIMIT_MESSAGE = 'Bạn tra cứu quá nhanh, vui lòng thử lại sau ít phút.';

/**
 * Giới hạn tra cứu theo IP. Danh sách cấm xuất cảnh chặt hơn vì là dữ liệu cá nhân,
 * tránh bị quét hàng loạt theo tên.
 */
export function isLookupLimited(ip: string, tab: string): Promise<boolean> {
  const exit = tab === 'xuatcanh';
  return isRateLimited(`lookup:${exit ? 'exit' : 'list'}:${ip}`, { max: exit ? 20 : 120, windowSeconds: 60 });
}
