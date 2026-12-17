import React from 'react';
import {PageShell} from '../../components/PageShell';
import {SalesPanel} from '../../components/SalesPanel';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';
import {useLang} from '../../utils/i18n';

type Props = {
  token: string;
  shop?: Shop;
};

export function SalesPage({token, shop}: Props) {
  const {t} = useLang();

  if (!shop) {
    return (
      <PageShell title={t('Sales', 'Bikri', 'فروخت')}>
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title={t('Sales', 'Bikri')}>
      <SalesPanel token={token} shop={shop} />
    </PageShell>
  );
}
