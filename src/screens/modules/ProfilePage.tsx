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
    <PageShell title={t('Profile', 'Mera Account')} copy={t('Update your account name and email from this page.', 'Apna naam aur email tabdeel karein.')}>
      <ProfilePanel token={token} user={user} onUpdated={onUpdated} />
    </PageShell>
  );
}