import React from 'react';
import {InvestorReportPanel} from '../../components/InvestorReportPanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';

type Props = {
  token: string;
  shop?: Shop;
};

export function InvestorReportsPage({token, shop}: Props) {
  if (!shop) {
    return (
      <PageShell title="Investor Reports" copy="Generate and review daily payout reports.">
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title="Investor Reports" copy="Generate and review daily payout reports.">
      <InvestorReportPanel token={token} shop={shop} />
    </PageShell>
  );
}