import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { ipFromHeaders, isLookupLimited, LOOKUP_LIMIT_MESSAGE } from '@/lib/data/ratelimit';
import TraCuuClient, { type Tab } from '@/components/tracuu/TraCuuClient';
import { BHXH_ENABLED, PAGE_SIZE } from '@/lib/config';
import { getBhxhDebts, getExitBans, getLatestPeriods, getTaxDebts } from '@/lib/data/lookup';
import { getDataSources } from '@/lib/data/site';

export const metadata: Metadata = {
  title: 'Tra cứu nợ thuế & BHXH',
  description:
    'Tra cứu nợ thuế theo mã số thuế hoặc CCCD, và danh sách cá nhân bị tạm hoãn xuất cảnh.',
};

type SearchParams = { tab?: string; q?: string; page?: string };

export default async function TraCuuPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const tab: Tab = sp.tab === 'bhxh' && BHXH_ENABLED ? 'bhxh' : sp.tab === 'xuatcanh' ? 'xuatcanh' : 'tax';
  const q = (sp.q ?? '').slice(0, 200);
  const page = Math.max(1, Number(sp.page ?? '1') || 1);

  const args = { q, page, pageSize: PAGE_SIZE };
  const sources = await getDataSources();
  // Tra cứu cấm xuất cảnh qua địa chỉ trang cũng phải chịu cùng giới hạn như API
  const limited = tab === 'xuatcanh' && q !== '' && (await isLookupLimited(ipFromHeaders(await headers()), tab));
  // Hai truy vấn độc lập nhau: kỳ công bố hỏng thì vẫn phải hiện kết quả tra cứu
  const [dataResult, periodResult] = await Promise.allSettled([
    limited
      ? Promise.reject(new Error(LOOKUP_LIMIT_MESSAGE))
      : tab === 'bhxh'
        ? getBhxhDebts(args)
        : tab === 'xuatcanh'
          ? getExitBans(args)
          : getTaxDebts(args),
    getLatestPeriods(),
  ]);
  const initial =
    dataResult.status === 'fulfilled'
      ? dataResult.value
      : { rows: [], total: 0, page, pageSize: PAGE_SIZE };
  const taxPeriod =
    periodResult.status === 'fulfilled' ? periodResult.value.taxPeriod : sources.taxPeriodFallback;

  return (
    <div>
      <div className="page-header">
        <div className="ph-inner">
          <h2>Tra cứu nợ thuế &amp; BHXH</h2>
          <p>Nhập số CCCD hoặc mã số thuế để tra cứu tình trạng nợ</p>
        </div>
      </div>
      <TraCuuClient
        tab={tab}
        q={q}
        page={page}
        initial={initial}
        initialError={dataResult.status === 'rejected' ? (limited ? LOOKUP_LIMIT_MESSAGE : 'Lỗi tra cứu.') : ''}
        taxPeriod={taxPeriod}
      />
    </div>
  );
}
