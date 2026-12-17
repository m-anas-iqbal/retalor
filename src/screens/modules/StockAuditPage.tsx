import React from 'react';
import {PageShell} from '../../components/PageShell';
import {ShopRequiredCard} from '../../components/ShopRequiredCard';
import {StockAuditPanel} from '../../components/StockAuditPanel';
import type {Shop} from '../../types/api';
import {useLang} from '../../utils/i18n';

type Props = {
  token: string;
  shop?: Shop;
  role: string;
};

export function StockAuditPage({token, shop, role}: Props) {
  const {t} = useLang();

  return (
    <PageShell title={t('Stock Audits', 'Maal ki Ginti', 'اسٹاک گنتی')}>
      {shop ? <StockAuditPanel token={token} shop={shop} role={role} /> : <ShopRequiredCard />}
    </PageShell>
  );
}
