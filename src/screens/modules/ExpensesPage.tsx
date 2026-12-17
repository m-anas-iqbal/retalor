import React from 'react';
import {ExpensePanel} from '../../components/ExpensePanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';
import {useLang} from '../../utils/i18n';

type Props = {
  token: string;
  shop?: Shop;
};

export function ExpensesPage({token, shop}: Props) {
  const {t} = useLang();

  if (!shop) {
    return (
      <PageShell title={t('Expenses', 'Kharcha', 'اخراجات')}>
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title={t('Expenses', 'Kharcha')}>
      <ExpensePanel token={token} shop={shop} />
    </PageShell>
  );
}
