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
  const title = t('Investor Reports', 'Partner Reports');
  const copy = t('Generate and review daily payout reports.', 'Rozana partner payout reports banayein aur dekhein.');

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