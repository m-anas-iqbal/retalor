import React from 'react';
import {EmployeePanel} from '../../components/EmployeePanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop, User} from '../../types/api';

type Props = {
  token: string;
  shop?: Shop;
  user: User;
};

export function EmployeesPage({token, shop, user}: Props) {
  if (!shop) {
    return (
      <PageShell title="Employees" copy="Add staff and manage shop access.">
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title="Employees" copy="Add staff and manage shop access.">
      <EmployeePanel token={token} shop={shop} user={user} />
    </PageShell>
  );
}