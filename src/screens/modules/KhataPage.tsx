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
    <PageShell title={t('Khata (Udhaar & Baqaya)', 'Khata (Udhaar aur Baqaya)')}>
      {shop ? <KhataPanel token={token} shop={shop} /> : <ShopRequiredCard />}
    </PageShell>
  );
}
