import React from 'react';
import {ExpensePanel} from '../../components/ExpensePanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';

type Props = {
  token: string;
  shop?: Shop;
};

export function ExpensesPage({token, shop}: Props) {
  if (!shop) {
    return (
      <PageShell title="Expenses" copy="Record daily expenses and expense types.">
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title="Expenses" copy="Record daily expenses and expense types.">
      <ExpensePanel token={token} shop={shop} />
    </PageShell>
  );
}