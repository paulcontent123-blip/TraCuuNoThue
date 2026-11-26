import 'server-only';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { TABLES } from '@/lib/supabase/env';
import type { Lead, LeadSource } from '@/lib/types';

export type NewLeadInput = {
  source: LeadSource;
  name: string;
  phone: string;
  email?: string | null;
  company?: string | null;
  need?: string | null;
  message?: string | null;
  ip?: string | null;
};

export async function createLead(input: NewLeadInput): Promise<Lead> {
  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình Supabase nên không lưu được yêu cầu.');
  const { data, error } = await sb
    .from(TABLES.leads)
    .insert({
      source: input.source,
      name: input.name,
      phone: input.phone,
      email: input.email ?? null,
      company: input.company ?? null,
      need: input.need ?? null,
      message: input.message ?? null,
      ip: input.ip ?? null,
    })
    .select('id,source,name,phone,email,company,need,message,status,created_at')
    .single();
  if (error) throw new Error('Không lưu được yêu cầu: ' + error.message);
  return data as Lead;
}

export async function listLeads(limit = 100): Promise<Lead[]> {
  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình Supabase nên không tải được danh sách leads.');
  const { data, error } = await sb
    .from(TABLES.leads)
    .select('id,source,name,phone,email,company,need,message,status,created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error('Lỗi tải danh sách leads: ' + error.message);
  return (data ?? []) as Lead[];
}

export async function updateLeadStatus(id: string, status: Lead['status']): Promise<void> {
  const sb = supabaseAdmin();
  if (!sb) throw new Error('Chưa cấu hình Supabase nên không cập nhật được trạng thái.');
  const { error } = await sb.from(TABLES.leads).update({ status }).eq('id', id);
  if (error) throw new Error('Không cập nhật được trạng thái: ' + error.message);
}
