import React from 'react';
import {ProfilePanel} from '../../components/ProfilePanel';
import {PageShell} from '../../components/PageShell';
import type {User} from '../../types/api';

type Props = {
  token: string;
  user: User;
  onUpdated: (user: User) => void;
};

export function ProfilePage({token, user, onUpdated}: Props) {
  return (
    <PageShell title="Profile" copy="Update your account name and email from this page.">
      <ProfilePanel token={token} user={user} onUpdated={onUpdated} />
    </PageShell>
  );
}