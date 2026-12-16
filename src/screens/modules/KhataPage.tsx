import React from 'react';
import {KhataPanel} from '../../components/KhataPanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';

type Props = {
  token: string;
  shop?: Shop;
};

export function KhataPage({token, shop}: Props) {
  return (
    <PageShell title="Khata (Udhaar & Baqaya)" copy="Track customer receivables, supplier payables, and send WhatsApp reminders.">
      {shop ? <KhataPanel token={token} shop={shop} /> : <ShopRequiredCard />}
    </PageShell>
  );
}
