import React from 'react';
import {KhataPanel} from '../../components/KhataPanel';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import type {Shop} from '../../types/api';
import {useLang} from '../../utils/i18n';

type Props = {
  token: string;
  shop?: Shop;
};

export function KhataPage({token, shop}: Props) {
  const {t} = useLang();

  return (
    <PageShell title={t('Ledger (Credit & Payable)', 'Khata (Udhaar aur Baqaya)', 'کھاتہ (ادھار اور بقایا)')}>
      {shop ? <KhataPanel token={token} shop={shop} /> : <ShopRequiredCard />}
    </PageShell>
  );
}
