import 'server-only';
import type { Browser, Page } from 'playwright-core';
import { companyFromText, detailFromBody, mstFromText, nameFromTitle, noticeKind } from './customs-parse';
import type { CustomsNotice } from './types';

/**
 * Lấy thông báo tạm hoãn xuất cảnh từ cổng Hải quan.
 *
 * Trang nạp dữ liệu bằng JavaScript nên phải mở bằng trình duyệt thật (Chrome/Edge có sẵn
 * trên máy), đi đúng như người dùng và nghỉ giữa các trang. Không giả lập hay vượt cơ chế
 * chống robot: trang không trả dữ liệu thì dừng và báo lỗi.
 * Chỉ chạy được trên máy/máy chủ có cài trình duyệt, không chạy trên Vercel.
 */
const BASE = 'https://www.customs.gov.vn/';
const LIST_URL = BASE + 'index.jsp?pageId=8&cid=1294&LinhVuc=541';
const detailUrl = (id: string) => `${BASE}index.jsp?pageId=3&id=${id}&cid=1294`;

export class SourceError extends Error {}

async function withPage<T>(work: (page: Page) => Promise<T>): Promise<T> {
  if (process.env.VERCEL) {
    throw new SourceError(
      'Lấy dữ liệu Hải quan cần trình duyệt Chrome nên chưa chạy được trên Vercel. Hãy mở web trên máy của bạn (npm run dev) để lấy; dữ liệu vẫn được ghi vào cùng database.',
    );
  }
  const { chromium } = await import('playwright-core');
  let browser: Browser | null = null;
  for (const channel of ['chrome', 'msedge']) {
    try {
      browser = await chromium.launch({ channel, headless: true });
      break;
    } catch {
      /* thử trình duyệt kế tiếp */
    }
  }
  if (!browser) throw new SourceError('Không mở được trình duyệt. Máy cần cài Google Chrome hoặc Microsoft Edge.');
  try {
    return await work(await browser.newPage());
  } finally {
    await browser.close();
  }
}

const isoDate = (dmy: string) => {
  const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(dmy);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
};

/** 100 thông báo mới nhất, đọc từ bảng danh sách */
export function fetchCustomsList(): Promise<CustomsNotice[]> {
  return withPage(async (page) => {
    await page.goto(LIST_URL, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    try {
      await page.waitForSelector('#tbl-lich a[href*="pageId=3&id="]', { timeout: 30_000 });
    } catch {
      throw new SourceError('Cổng Hải quan không trả về danh sách (trang đổi giao diện, đang lỗi hoặc yêu cầu xác minh). Hãy thử lại sau.');
    }
    await page.selectOption('select[name="tbl-lich_length"]', '100').catch(() => undefined);
    await page.waitForTimeout(500);
    const rows = await page.$$eval('#tbl-lich tbody tr', (trs) =>
      trs.map((tr) => ({
        cells: Array.from((tr as HTMLTableRowElement).cells).map((c) => c.innerText.trim()),
        href: tr.querySelector('a')?.getAttribute('href') ?? '',
      })),
    );
    return rows.flatMap(({ cells, href }) => {
      const id = /[?&]id=(\d+)/.exec(href)?.[1];
      if (!id || cells.length < 4) return [];
      const [number, agency, date, title] = cells;
      return [
        {
          id,
          number,
          agency,
          date: isoDate(date),
          title,
          kind: noticeKind(title),
          name: nameFromTitle(title),
          birthYear: '',
          company: companyFromText(title),
          mst: mstFromText(title),
          amount: 0,
          effectiveFrom: '',
          detailed: false,
          url: detailUrl(id),
          imported: false,
        } satisfies CustomsNotice,
      ];
    });
  });
}

export type CustomsDetail = Pick<CustomsNotice, 'id' | 'name' | 'birthYear' | 'company' | 'mst' | 'amount' | 'effectiveFrom'>;

/** Mở lần lượt từng thông báo để lấy thêm thông tin (nếu trang có đăng toàn văn) */
export function fetchCustomsDetails(ids: string[]): Promise<CustomsDetail[]> {
  return withPage(async (page) => {
    const out: CustomsDetail[] = [];
    for (const id of ids) {
      await page.goto(detailUrl(id), { waitUntil: 'domcontentloaded', timeout: 30_000 });
      const ready = await page
        .waitForFunction(() => document.body.innerText.includes('Ngày ban hành'), null, { timeout: 20_000 })
        .then(() => true)
        .catch(() => false);
      if (!ready) continue;
      await page.waitForTimeout(800);
      const text = await page.innerText('body');
      const start = text.indexOf('Chi tiết văn bản');
      const end = text.indexOf('Cổng Thông tin điện tử Cục Hải quan');
      const body = text.slice(Math.max(start, 0), end > 0 ? end : undefined);
      const info = detailFromBody(body);
      out.push({
        id,
        ...info,
        company: companyFromText(body),
        mst: mstFromText(body),
        effectiveFrom: isoDate(/Ngày hiệu lực\s*([\d/]+)/.exec(body)?.[1] ?? ''),
      });
    }
    return out;
  });
}
