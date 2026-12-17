import React from 'react';
import {SubscriptionPanel} from '../../components/SubscriptionPanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';
import {useLang} from '../../utils/i18n';

type Props = {
  token: string;
  shop?: Shop;
};

export function SubscriptionPage({token, shop}: Props) {
  const {t} = useLang();
  const title = t('Plan & Billing', 'Plan aur Adayegi', 'پلان اور بلنگ');
  const copy = t('Manage plans, cash payments, and bank transfers.', 'Plan aur adayegiyon ka intizam karein.', 'پلان اور ادائیگیوں کا انتظام کریں۔');

  if (!shop) {
    return (
      <PageShell title={title} copy={copy}>
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title={title} copy={copy}>
      <SubscriptionPanel token={token} shop={shop} />
    </PageShell>
  );
}