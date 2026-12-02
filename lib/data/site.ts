import 'server-only';
import { cache } from 'react';
import { supabasePublic } from '@/lib/supabase/server';
import { TABLES } from '@/lib/supabase/env';
import type { Accent } from '@/lib/types';

/**
 * Nội dung website lấy từ database (bảng tc_partners, tc_services,
 * tc_partnership_models, tc_settings). Sửa nội dung trong Supabase là web đổi
 * theo, không cần sửa code.
 */

export type SiteInfo = { name: string; sub: string; domain: string };
export type DataSources = {
  tax: string;
  bhxh: string;
  taxPeriodFallback: string;
  bhxhPeriodFallback: string;
};
export type AppInfo = { ios_url: string; android_url: string; launch_note: string; intro: string };
export type ConsultNote = { lead_time: string; channel: string };

export type { Accent };

export type ServiceItem = {
  code: string;
  number: string;
  title: string;
  homeTitle: string;
  summary: string;
  description: string;
  badgeLabel: string;
  accent: Accent;
  homeBullets: string[];
  detailCards: Array<{ heading: string; items: string[] }>;
  priceNote: string;
};

export type PartnershipModel = {
  code: string;
  icon: string;
  label: string;
  title: string;
  homeDesc: string;
  description: string;
  benefits: Array<{ icon: string; title: string; desc: string }>;
  fitNote: string;
  ctaLabel: string;
  formValue: string;
  accent: Accent;
};

/**
 * Chỉ dùng khi không đọc được database (mất kết nối, chưa chạy migration)
 * để header/footer không trống trơn. Mọi nội dung khác lấy từ DB.
 */
const FALLBACK_SITE: SiteInfo = { name: 'tracuu', sub: 'Nợ thuế & BHXH', domain: 'tracuu.vn' };
const FALLBACK_SOURCES: DataSources = {
  tax: 'Cục Thuế',
  bhxh: 'BHXH',
  taxPeriodFallback: '—',
  bhxhPeriodFallback: '—',
};

type SettingsMap = Record<string, unknown>;

const getSettingsMap = cache(async (): Promise<SettingsMap> => {
  const sb = supabasePublic();
  if (!sb) return {};
  const { data, error } = await sb.from(TABLES.settings).select('key,value');
  if (error || !data) return {};
  const out: SettingsMap = {};
  for (const row of data) out[row.key as string] = row.value;
  return out;
});

export const getSiteInfo = cache(async (): Promise<SiteInfo> => {
  const map = await getSettingsMap();
  const v = map.site as Partial<SiteInfo> | undefined;
  return { ...FALLBACK_SITE, ...(v ?? {}) };
});

export const getDataSources = cache(async (): Promise<DataSources> => {
  const map = await getSettingsMap();
  const v = (map.data_sources ?? {}) as Record<string, string>;
  return {
    tax: v.tax || FALLBACK_SOURCES.tax,
    bhxh: v.bhxh || FALLBACK_SOURCES.bhxh,
    taxPeriodFallback: v.tax_period_fallback || FALLBACK_SOURCES.taxPeriodFallback,
    bhxhPeriodFallback: v.bhxh_period_fallback || FALLBACK_SOURCES.bhxhPeriodFallback,
  };
});

export const getNeedOptions = cache(async (): Promise<string[]> => {
  const map = await getSettingsMap();
  return Array.isArray(map.need_options) ? (map.need_options as string[]) : [];
});

export const getPartnerFormOptions = cache(async (): Promise<string[]> => {
  const map = await getSettingsMap();
  return Array.isArray(map.partner_form_options) ? (map.partner_form_options as string[]) : [];
});

export const getAppInfo = cache(async (): Promise<AppInfo> => {
  const map = await getSettingsMap();
  const v = (map.app_info ?? {}) as Partial<AppInfo>;
  return {
    ios_url: v.ios_url ?? '',
    android_url: v.android_url ?? '',
    launch_note: v.launch_note ?? '',
    intro: v.intro ?? '',
  };
});

export const getConsultNote = cache(async (): Promise<ConsultNote> => {
  const map = await getSettingsMap();
  const v = (map.consult_note ?? {}) as Partial<ConsultNote>;
  return { lead_time: v.lead_time ?? '24 giờ làm việc', channel: v.channel ?? 'Zalo' };
});

export const getPartners = cache(async (): Promise<string[]> => {
  const sb = supabasePublic();
  if (!sb) return [];
  const { data, error } = await sb
    .from(TABLES.partners)
    .select('name')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error || !data) return [];
  return data.map((r) => r.name as string);
});

export const getServices = cache(async (): Promise<ServiceItem[]> => {
  const sb = supabasePublic();
  if (!sb) return [];
  const { data, error } = await sb
    .from(TABLES.services)
    .select('code,number,title,home_title,summary,description,badge_label,accent,home_bullets,detail_cards,price_note')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error || !data) return [];
  return data.map((r, index) => ({
    code: r.code ?? '',
    // Số thứ tự tính theo vị trí hiện tại để luôn liền mạch khi thêm, xoá, đổi thứ tự
    number: String(index + 1).padStart(2, '0'),
    title: r.title ?? '',
    homeTitle: r.home_title || r.title || '',
    summary: r.summary ?? '',
    description: r.description ?? '',
    badgeLabel: r.badge_label ?? '',
    accent: (r.accent ?? 'blue') as Accent,
    homeBullets: Array.isArray(r.home_bullets) ? (r.home_bullets as string[]) : [],
    detailCards: Array.isArray(r.detail_cards)
      ? (r.detail_cards as Array<{ heading: string; items: string[] }>)
      : [],
    priceNote: r.price_note ?? '',
  }));
});

export const getPartnershipModels = cache(async (): Promise<PartnershipModel[]> => {
  const sb = supabasePublic();
  if (!sb) return [];
  const { data, error } = await sb
    .from(TABLES.partnershipModels)
    .select('code,icon,label,title,home_desc,description,benefits,fit_note,cta_label,form_value,accent')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error || !data) return [];
  return data.map((r) => ({
    code: r.code ?? '',
    icon: r.icon ?? '',
    label: r.label ?? '',
    title: r.title ?? '',
    homeDesc: r.home_desc ?? '',
    description: r.description ?? '',
    benefits: Array.isArray(r.benefits)
      ? (r.benefits as Array<{ icon: string; title: string; desc: string }>)
      : [],
    fitNote: r.fit_note ?? '',
    ctaLabel: r.cta_label ?? '',
    formValue: r.form_value ?? '',
    accent: (r.accent ?? 'blue') as Accent,
  }));
});

/** Màu nhấn dùng chung cho dịch vụ và mô hình hợp tác */
export function accentColor(accent: Accent): string | undefined {
  if (accent === 'teal') return 'var(--teal)';
  if (accent === 'amber') return 'var(--amber)';
  return undefined;
}

export function accentBg(accent: Accent): string | undefined {
  if (accent === 'teal') return 'rgba(14,158,138,.1)';
  if (accent === 'amber') return 'rgba(224,123,14,.1)';
  return undefined;
}

export function accentSoftBg(accent: Accent): string | undefined {
  if (accent === 'teal') return 'rgba(14,158,138,.08)';
  if (accent === 'amber') return 'rgba(224,123,14,.08)';
  return undefined;
}

export function accentNumberColor(accent: Accent): string {
  if (accent === 'teal') return 'rgba(14,158,138,.12)';
  if (accent === 'amber') return 'rgba(224,123,14,.12)';
  return 'var(--a-bg)';
}
