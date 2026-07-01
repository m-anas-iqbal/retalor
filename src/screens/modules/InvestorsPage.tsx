import React from 'react';
import {InvestorPanel} from '../../components/InvestorPanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';

type Props = {
  token: string;
  shop?: Shop;
};

export function InvestorsPage({token, shop}: Props) {
  if (!shop) {
    return (
      <PageShell title="Investors" copy="Manage shop investors and payout rules.">
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title="Investors" copy="Manage shop investors and payout rules.">
      <InvestorPanel token={token} shop={shop} />
    </PageShell>
  );
}