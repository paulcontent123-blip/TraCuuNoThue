import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL, hasSupabase } from './env';

let cached: SupabaseClient | null = null;

/** Client đọc dữ liệu công khai (anon key, dùng cho Server Component) */
export function supabasePublic(): SupabaseClient | null {
  if (!hasSupabase) return null;
  if (!cached) {
    cached = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cached;
}
