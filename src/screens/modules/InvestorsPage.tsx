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
  const title = t('Investors', 'Hissedar', 'سرمایہ کار');
  const copy = t('Manage shop investors and payout rules.', 'Dukaan ke hissedar aur un ke hisse ka intizam karein.', 'دکان کے سرمایہ کار اور ان کے حصے کا انتظام کریں۔');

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