import React from 'react';
import {ShopPanel} from '../../components/ShopPanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop, User} from '../../types/api';
import {useLang} from '../../utils/i18n';

type Props = {
  token: string;
  user: User;
  shop?: Shop;
  onUpdated: (shop: Shop) => void;
};

export function ShopPage({token, user, shop, onUpdated}: Props) {
  const {t} = useLang();
  const title = t('Shop Info', 'Dukaan Info');
  const copy = t('Edit shop details, address, and contact information.', 'Dukaan ka naam, phone aur pata tabdeel karein.');

  if (!shop) {
    return (
      <PageShell title={title} copy={copy}>
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title={title} copy={copy}>
      <ShopPanel token={token} user={user} shop={shop} onUpdated={onUpdated} />
    </PageShell>
  );
}