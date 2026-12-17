import React from 'react';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';
import {useLang} from '../../utils/i18n';
import {ProductsScreen} from '../ProductsScreen';

type Props = {
  token: string;
  shop?: Shop;
  onOpenCategories?: () => void;
  onOpenStockReport?: () => void;
};

export function ProductsPage({token, shop, onOpenCategories, onOpenStockReport}: Props) {
  const {t} = useLang();

  if (!shop) {
    return (
      <PageShell title={t('Products & Stock', 'Saman aur Maal', 'سامان اور اسٹاک')}>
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
