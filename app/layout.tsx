import type { Metadata } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import './globals.css';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import UiProvider from '@/components/UiProvider';
import { getAppInfo, getConsultNote, getDataSources, getSiteInfo } from '@/lib/data/site';
import { getLatestPeriods } from '@/lib/data/lookup';

export const metadata: Metadata = {
  title: {
    default: 'tracuu — Tra cứu nợ thuế & bảo hiểm xã hội',
    template: '%s | tracuu',
  },
  description:
    'Tra cứu danh sách doanh nghiệp nợ thuế, nợ bảo hiểm xã hội và cá nhân bị tạm hoãn xuất cảnh.',
  keywords: ['tra cứu nợ thuế', 'nợ bhxh', 'cấm xuất cảnh', 'mã số thuế', 'doanh nghiệp nợ thuế'],
  openGraph: {
    title: 'tracuu — Tra cứu nợ thuế & bảo hiểm xã hội',
    description: 'Dữ liệu nợ thuế và bảo hiểm xã hội của doanh nghiệp.',
    type: 'website',
    locale: 'vi_VN',
  },
};

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['300', '400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-bvp',
});

const themeInit = `(function(){try{var t=localStorage.getItem('tracuu-theme');if(t)document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [site, sources, appInfo, consultNote] = await Promise.all([
    getSiteInfo(),
    getDataSources(),
    getAppInfo(),
    getConsultNote(),
  ]);

  // getLatestPeriods chỉ đọc 2 dòng, không đếm toàn bảng, và được cache theo
  // từng request nên trang con gọi lại cũng không tốn thêm truy vấn.
  const { taxPeriod, bhxhPeriod } = await getLatestPeriods();

  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <UiProvider appInfo={appInfo} consultNote={consultNote}>
          <Nav site={site} sources={sources} taxPeriod={taxPeriod} bhxhPeriod={bhxhPeriod} />
          {children}
          <Footer site={site} sources={sources} taxPeriod={taxPeriod} bhxhPeriod={bhxhPeriod} />
        </UiProvider>
      </body>
    </html>
  );
}
