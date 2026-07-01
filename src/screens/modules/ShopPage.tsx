import React from 'react';
import {ShopPanel} from '../../components/ShopPanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop, User} from '../../types/api';

type Props = {
  token: string;
  user: User;
  shop?: Shop;
  onUpdated: (shop: Shop) => void;
};

export function ShopPage({token, user, shop, onUpdated}: Props) {
  if (!shop) {
    return (
      <PageShell title="Shop" copy="Edit shop details, address, and contact information.">
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title="Shop" copy="Edit shop details, address, and contact information.">
      <ShopPanel token={token} user={user} shop={shop} onUpdated={onUpdated} />
    </PageShell>
  );
}