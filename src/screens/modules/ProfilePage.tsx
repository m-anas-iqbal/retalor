import React from 'react';
import {ProfilePanel} from '../../components/ProfilePanel';
import {PageShell} from '../../components/PageShell';
import type {User} from '../../types/api';
import {useLang} from '../../utils/i18n';

type Props = {
  token: string;
  user: User;
  onUpdated: (user: User) => void;
};

export function ProfilePage({token, user, onUpdated}: Props) {
  const {t} = useLang();

  return (
    <PageShell title={t('Profile', 'Mera Khata', 'میرا اکاؤنٹ')} copy={t('Update your account name and email from this page.', 'Apna naam aur barqi pata tabdeel karein.', 'اپنا نام اور ای میل تبدیل کریں۔')}>
      <ProfilePanel token={token} user={user} onUpdated={onUpdated} />
    </PageShell>
  );
}