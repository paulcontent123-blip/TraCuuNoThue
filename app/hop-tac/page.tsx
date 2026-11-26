import type { Metadata } from 'next';
import HopTacClient from '@/components/hoptac/HopTacClient';
import { getPartnerFormOptions, getPartnershipModels } from '@/lib/data/site';

export const metadata: Metadata = {
  title: 'Hợp tác với chúng tôi',
  description:
    'Các mô hình hợp tác chiến lược: dịch vụ thuế – pháp lý – kiểm toán, quảng cáo, quản trị tài sản và vay tài chính doanh nghiệp.',
};

export const revalidate = 300;

export default async function HopTacPage() {
  const [models, formOptions] = await Promise.all([getPartnershipModels(), getPartnerFormOptions()]);

  return (
    <div>
      <div className="page-header">
        <div className="ph-inner">
          <h2>Hợp tác với chúng tôi</h2>
          <p>Các mô hình hợp tác chiến lược dành cho đối tác chuyên nghiệp, thương hiệu và tổ chức tài chính</p>
        </div>
      </div>
      <HopTacClient models={models} formOptions={formOptions} />
    </div>
  );
}
