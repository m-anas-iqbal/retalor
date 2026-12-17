import React from 'react';
import {EmployeePanel} from '../../components/EmployeePanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop, User} from '../../types/api';
import {useLang} from '../../utils/i18n';

type Props = {
  token: string;
  shop?: Shop;
  user: User;
};

export function EmployeesPage({token, shop, user}: Props) {
  const {t} = useLang();
  const title = t('Staff', 'Mulaazim', 'عملہ');
  const copy = t('Add staff and manage shop access.', 'Mulaazim shaamil karein aur dukaan ki rasai tarteeb dein.', 'عملہ شامل کریں اور دکان کی رسائی کا انتظام کریں۔');

  if (!shop) {
    return (
      <PageShell title={title} copy={copy}>
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title={title} copy={copy}>
      <EmployeePanel token={token} shop={shop} user={user} />
    </PageShell>
  );
}