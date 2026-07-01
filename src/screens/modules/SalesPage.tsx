import React from 'react';
import {SalesPanel} from '../../components/SalesPanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';

type Props = {
  token: string;
  shop?: Shop;
};

export function SalesPage({token, shop}: Props) {
  if (!shop) {
    return (
      <PageShell title="Sales" copy="Add daily and hourly sales entries.">
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title="Sales" copy="Add daily and hourly sales entries.">
      <SalesPanel token={token} shop={shop} />
    </PageShell>
  );
}