import React from 'react';
import {PageShell} from '../../components/PageShell';
import {PurchasePanel} from '../../components/PurchasePanel';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';

type Props = {
  token: string;
  shop?: Shop;
};

export function PurchasesPage({token, shop}: Props) {
  return (
    <PageShell title="Purchases" copy="Record supplier bills, cash or udhaar purchases, and upload slip photos.">
      {shop ? <PurchasePanel token={token} shop={shop} /> : <ShopRequiredCard />}
    </PageShell>
  );
}
