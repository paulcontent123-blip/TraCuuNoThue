import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL, hasSupabaseAdmin } from './env';

let cached: SupabaseClient | null = null;

/**
 * Client toàn quyền (service_role) — CHỈ dùng trong API route / server action.
 * Không bao giờ import vào Client Component.
 */
export function supabaseAdmin(): SupabaseClient | null {
  if (!hasSupabaseAdmin) return null;
  if (!cached) {
    cached = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cached;
}
