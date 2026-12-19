import type { SystemUser } from '../types';

const ALL_TABS = [
  'dashboard', 'workOrders', 'dailyReports', 'timeSheets', 'measurementBulletins',
  'quotes', 'clients', 'companies', 'users', 'financial', 'managerialReport',
  'services', 'contracts', 'equipmentTags', 'teamMembers', 'settings', 'billing',
] as const;

export type AppTabId = (typeof ALL_TABS)[number] | string;

const ROLE_TABS: Record<string, string[]> = {
  admin: [...ALL_TABS],
  manager: [...ALL_TABS],
  operator: [
    'dashboard', 'workOrders', 'dailyReports', 'timeSheets', 'measurementBulletins',
    'quotes', 'clients', 'financial', 'managerialReport', 'services', 'contracts',
    'equipmentTags', 'teamMembers', 'settings',
  ],
  technician: [
    'dashboard', 'workOrders', 'dailyReports', 'timeSheets', 'measurementBulletins',
    'equipmentTags', 'teamMembers',
  ],
  finance: [
    'dashboard', 'quotes', 'clients', 'financial', 'managerialReport',
    'measurementBulletins', 'settings', 'billing',
  ],
  requester: [
    'dashboard', 'workOrders', 'dailyReports', 'timeSheets', 'measurementBulletins',
  ],
};

export function canUserAccessTab(user: SystemUser | null | undefined, tab: string): boolean {
  if (!user) return false;
  if ((user as any).isOwner) return true;
  const role = String(user.role || 'operator').toLowerCase();
  if (role === 'admin' || role === 'manager') return true;
  const allowed = ROLE_TABS[role] || ROLE_TABS.operator;
  if (tab === 'billing') {
    return role === 'admin' || role === 'manager' || !!(user as any).isOwner;
  }
  return allowed.includes(tab);
}

export function canUserCreateWorkOrder(user: SystemUser | null | undefined): boolean {
  if (!user) return false;
  if ((user as any).isOwner) return true;
  const role = String(user.role || '').toLowerCase();
  return !['requester', 'finance'].includes(role);
}

export function canUserManageFinancial(user: SystemUser | null | undefined): boolean {
  if (!user) return false;
  if ((user as any).isOwner) return true;
  const role = String(user.role || '').toLowerCase();
  return ['admin', 'manager', 'finance', 'operator'].includes(role);
}

export function getRoleInfo(role?: string | null) {
  const r = String(role || 'operator').toLowerCase();
  const map: Record<string, { label: string; shortLabel: string; badgeColor: string }> = {
    admin: { label: 'Administrador', shortLabel: 'Admin', badgeColor: 'bg-amber-500/15 text-amber-600 border border-amber-500/30' },
    manager: { label: 'Gestor', shortLabel: 'Gestor', badgeColor: 'bg-sky-500/15 text-sky-700 border border-sky-500/30' },
    operator: { label: 'Operador', shortLabel: 'Oper.', badgeColor: 'bg-emerald-500/15 text-emerald-700 border border-emerald-500/30' },
    technician: { label: 'Técnico', shortLabel: 'Téc.', badgeColor: 'bg-violet-500/15 text-violet-700 border border-violet-500/30' },
    finance: { label: 'Financeiro', shortLabel: 'Fin.', badgeColor: 'bg-rose-500/15 text-rose-700 border border-rose-500/30' },
    requester: { label: 'Solicitante', shortLabel: 'Sol.', badgeColor: 'bg-neutral-500/15 text-neutral-600 border border-neutral-400/30' },
  };
  return map[r] || map.operator;
}
