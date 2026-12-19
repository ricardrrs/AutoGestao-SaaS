import React from 'react';
import type { SystemUser } from '../types';

export function hasCompletedTour(userId?: string, user?: SystemUser | null): boolean {
  if ((user as any)?.tourCompletedAt) return true;
  try {
    if (userId && localStorage.getItem(`autogestao_tour_${userId}`)) return true;
  } catch { /* ignore */ }
  return true; // desativado por padrão (não bloqueia uso)
}

interface Props {
  user: SystemUser;
  onFinish: () => void;
  onNavigateTab?: (tab: string) => void;
}

export const OnboardingTour: React.FC<Props> = ({ user, onFinish }) => {
  React.useEffect(() => {
    try {
      if (user?.id) localStorage.setItem(`autogestao_tour_${user.id}`, '1');
    } catch { /* ignore */ }
    onFinish();
  }, [user?.id, onFinish]);
  return null;
};
