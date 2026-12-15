import React from 'react';
import {ModuleBadge} from './ModuleBadge';

type Props = {
  icon: string;
  active?: boolean;
  compact?: boolean;
};

export function ModuleIcon({icon, active = false, compact = false}: Props) {
  return <ModuleBadge icon={icon} active={active} compact={compact} />;
}
