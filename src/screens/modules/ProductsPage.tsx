import React from 'react';
import {ProductsScreen} from '../ProductsScreen';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';

type Props = {
  token: string;
  shop?: Shop;
  onOpenCategories?: () => void;
  onOpenStockReport?: () => void;
};

export function ProductsPage({token, shop, onOpenCategories, onOpenStockReport}: Props) {
  if (!shop) {
    return (
      <PageShell title="Products" copy="Add and edit products in a separate page.">
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <ProductsScreen
      token={token}
      shop={shop}
      onOpenCategories={onOpenCategories}
      onOpenStockReport={onOpenStockReport}
    />
  );
}