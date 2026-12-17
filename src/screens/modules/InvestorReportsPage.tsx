import React from 'react';
import {InvestorReportPanel} from '../../components/InvestorReportPanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';
import {useLang} from '../../utils/i18n';

type Props = {
  token: string;
  shop?: Shop;
};

export function InvestorReportsPage({token, shop}: Props) {
  const {t} = useLang();
  const title = t('Investor Reports', 'Hissedar Hisaab', 'سرمایہ کار رپورٹس');
  const copy = t('Generate and review daily payout reports.', 'Rozana hissedar hisaab tayyar karein aur dekhein.', 'روزانہ سرمایہ کار رپورٹس تیار کریں اور دیکھیں۔');

  if (!shop) {
    return (
      <PageShell title={title} copy={copy}>
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title={title} copy={copy}>
      <InvestorReportPanel token={token} shop={shop} />
    </PageShell>
  );
}