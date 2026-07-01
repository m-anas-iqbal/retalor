import React from 'react';
import {SubscriptionPanel} from '../../components/SubscriptionPanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';

type Props = {
  token: string;
  shop?: Shop;
};

export function SubscriptionPage({token, shop}: Props) {
  if (!shop) {
    return (
      <PageShell title="Subscription" copy="Manage plans, cash payments, and IBFT approvals.">
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title="Subscription" copy="Manage plans, cash payments, and IBFT approvals.">
      <SubscriptionPanel token={token} shop={shop} />
    </PageShell>
  );
}