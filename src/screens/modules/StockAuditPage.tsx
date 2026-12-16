import React from 'react';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import {StockAuditPanel} from '../../components/StockAuditPanel';
import type {Shop} from '../../types/api';

type Props = {
  token: string;
  shop?: Shop;
  role: string;
};

export function StockAuditPage({token, shop, role}: Props) {
  return (
    <PageShell
      title="Stock Audits"
      copy="Run daily, weekly, or monthly physical stock counts. Owners approve & finalize stock.">
      {shop ? <StockAuditPanel token={token} shop={shop} role={role} /> : <ShopRequiredCard />}
    </PageShell>
  );
}
