import React from 'react';
import {PageShell} from '../../components/PageShell';
import {PurchasePanel} from '../../components/PurchasePanel';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';
import {useLang} from '../../utils/i18n';

type Props = {
  token: string;
  shop?: Shop;
};

export function PurchasesPage({token, shop}: Props) {
  const {t} = useLang();

  return (
    <PageShell title={t('Purchases', 'Khareedari', 'خریداری')}>
      {shop ? <PurchasePanel token={token} shop={shop} /> : <ShopRequiredCard />}
    </PageShell>
  );
}
