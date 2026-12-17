import React from 'react';
import {InvestorPanel} from '../../components/InvestorPanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';
import {useLang} from '../../utils/i18n';

type Props = {
  token: string;
  shop?: Shop;
};

export function InvestorsPage({token, shop}: Props) {
  const {t} = useLang();
  const title = t('Investors', 'Partners');
  const copy = t('Manage shop investors and payout rules.', 'Dukaan ke partners aur un ka hissa manage karein.');

  if (!shop) {
    return (
      <PageShell title={title} copy={copy}>
        <ShopRequiredCard />
      </PageShell>
    );
  }

  return (
    <PageShell title={title} copy={copy}>
      <InvestorPanel token={token} shop={shop} />
    </PageShell>
  );
}