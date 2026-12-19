/**
 * Cliente de dados AutoGestão — API REST + cache em memória.
 * Token em localStorage; dados de negócio nunca dependem de localStorage.
 */

import type {
  Client,
  Company,
  CompanyProfile,
  Contract,
  DailyReport,
  EquipmentTag,
  LaunchAsset,
  MeasurementBulletin,
  Quote,
  ServiceItem,
  SystemUser,
  TeamMember,
  TimeSheetReport,
  Transaction,
  WorkOrder,
} from '../types';
import { toCSV } from '../utils/formatters';

const TOKEN_KEY = 'autogestao_token';
const API_BASE = '';

type Listener = () => void;

interface AppState {
  company: CompanyProfile;
  companies: Company[];
  activeCompanyId: string;
  users: SystemUser[];
  currentUser: SystemUser;
  clients: Client[];
  services: ServiceItem[];
  contracts: Contract[];
  shifts: import("../types").ShiftSchedule[];
  equipmentTags: EquipmentTag[];
  launchAssets: LaunchAsset[];
  teamMembers: TeamMember[];
  quotes: Quote[];
  workOrders: WorkOrder[];
  dailyReports: DailyReport[];
  timeSheets: TimeSheetReport[];
  measurementBulletins: MeasurementBulletin[];
  transactions: Transaction[];
}

const emptyUser = (): SystemUser => ({
  id: '',
  name: '',
  email: '',
  role: 'operator',
  status: 'active',
  companyIds: [],
  permissions: {},
});

const emptyCompany = (): CompanyProfile => ({
  id: '',
  name: 'AutoGestão Serviços',
  legalName: '',
  document: '',
  isDefault: true,
  isActive: true,
});

let state: AppState = {
  company: emptyCompany(),
  companies: [],
  activeCompanyId: '',
  users: [],
  currentUser: emptyUser(),
  clients: [],
  services: [],
  contracts: [],
  shifts: [],
  equipmentTags: [],
  launchAssets: [],
  teamMembers: [],
  quotes: [],
  workOrders: [],
  dailyReports: [],
  timeSheets: [],
  measurementBulletins: [],
  transactions: [],
};

const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      /* ignore */
    }
  });
}

function getToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

async function api<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || res.statusText };
  }
  if (!res.ok) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
  }
  return data as T;
}

function applyStatePayload(data: any) {
  if (!data || typeof data !== 'object') return;

  const companies: Company[] = data.companies || (data.company ? [data.company] : []);
  state.companies = companies;
  state.company = (data.company as CompanyProfile) || companies.find((c) => c.isDefault) || companies[0] || emptyCompany();
  state.activeCompanyId = data.activeCompanyId || state.company.id || '';
  state.users = data.users || [];
  state.clients = data.clients || [];
  state.services = data.services || [];
  state.contracts = (data.contracts || []).map((c: any) => ({
    ...c,
    shiftId: c.shiftId || c.shift_id || '',
    shiftName: c.shiftName || c.shift_name || '',
    priceItems: c.priceItems || c.price_items || [],
  }));
  state.shifts = (data.shifts || []).map((s: any) => ({
    ...s,
    id: s.id,
    name: s.name,
    entryTime: s.entryTime || s.entry_time || '07:30',
    exitTime: s.exitTime || s.exit_time || '17:30',
    breakMinutes: s.breakMinutes ?? s.break_minutes ?? 60,
    overtimePercent: s.overtimePercent ?? s.overtime_percent ?? 50,
    weekendPercent: s.weekendPercent ?? s.weekend_percent ?? 100,
    holidayPercent: s.holidayPercent ?? s.holiday_percent ?? 100,
    nightPercent: s.nightPercent ?? s.night_percent ?? 20,
    nightStart: s.nightStart || s.night_start || '22:00',
    nightEnd: s.nightEnd || s.night_end || '05:00',
    isActive: s.isActive ?? s.is_active ?? true,
  }));
  state.equipmentTags = data.equipmentTags || data.equipment_tags || [];
  state.launchAssets = data.launchAssets || data.launch_assets || [];
  state.teamMembers = data.teamMembers || data.team_members || [];
  state.quotes = data.quotes || [];
  state.workOrders = data.workOrders || data.work_orders || [];
  state.dailyReports = data.dailyReports || data.daily_reports || [];
  state.timeSheets = data.timeSheets || data.time_sheets || [];
  state.measurementBulletins = data.measurementBulletins || data.measurement_bulletins || [];
  state.transactions = data.transactions || [];

  // NÃO alterar currentUser aqui.
  // A sessão autenticada vem de /api/login e /api/me — sobrescrever pelo state
  // causava "troca de usuário" (ex.: parecer logado como cliente) ao salvar orçamento.
  // Apenas reanexa dados do mesmo usuário na lista users (permissoes atualizadas).
  if (state.currentUser?.id) {
    const same = state.users.find((x) => x.id === state.currentUser.id);
    if (same) {
      state.currentUser = {
        ...state.currentUser,
        ...same,
        // garante campos de sessão prioritários
        id: state.currentUser.id,
        email: state.currentUser.email || same.email,
        role: state.currentUser.role || same.role,
      };
    }
  }
}

async function pushEntity(entity: string, item: Record<string, unknown>) {
  if (!getToken()) {
    throw new Error('Sessão expirada. Faça login novamente para gravar no banco.');
  }
  await api(`/api/${entity}`, { method: 'POST', body: JSON.stringify(item) });
}

async function deleteEntity(entity: string, id: string) {
  await api(`/api/${entity}/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

export const DEFAULT_LOGO_SVG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 40'%3E%3Ctext x='10' y='28' font-family='sans-serif' font-size='18' font-weight='700' fill='%23f59e0b'%3EAutoGestão%3C/text%3E%3C/svg%3E";

export const storage = {
  subscribe(fn: Listener) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  clearBrowserStorage() {
    // Mantém apenas o token; limpa lixo legado de dados de negócio
    try {
      const token = getToken();
      const remember = localStorage.getItem('autogestao_remember_email');
      const keys = Object.keys(localStorage);
      for (const k of keys) {
        if (k.startsWith('autogestao_') && k !== TOKEN_KEY && k !== 'autogestao_remember_email') {
          localStorage.removeItem(k);
        }
      }
      if (token) setToken(token);
      if (remember) localStorage.setItem('autogestao_remember_email', remember);
    } catch {
      /* ignore */
    }
  },

  hasToken() {
    return Boolean(getToken());
  },

  /** Força o usuário da sessão em memória (protege contra troca indevida). */
  restoreCurrentUser(user: SystemUser) {
    if (user?.id) {
      state.currentUser = user;
      notify();
    }
  },

  /** Recarrega todo o estado a partir do banco (API /api/state), preservando a sessão. */
  async reloadFromServer(): Promise<void> {
    const sessionUser = state.currentUser ? { ...state.currentUser } : null;
    const data = await api('/api/state');
    applyStatePayload(data);
    if (sessionUser?.id) {
      const same = state.users.find((x) => x.id === sessionUser.id);
      state.currentUser = same
        ? { ...sessionUser, ...same, id: sessionUser.id, email: sessionUser.email || same.email, role: sessionUser.role || same.role }
        : sessionUser;
    }
    notify();
  },

  isAuthenticated() {
    // Token é a fonte da verdade da sessão; currentUser pode estar hidratando
    return Boolean(getToken());
  },

  async restoreSession(): Promise<boolean> {
    if (!getToken()) return false;
    try {
      const me = await api<{ user?: SystemUser }>('/api/me');
      if (me?.user) {
        state.currentUser = {
          ...me.user,
          companyIds: (me.user as any).companyIds || (me.user as any).company_ids || [],
          clientIds: (me.user as any).clientIds || (me.user as any).client_ids || [],
          tenantId: (me.user as any).tenantId || (me.user as any).tenant_id,
          isOwner: Boolean((me.user as any).isOwner || (me.user as any).is_owner),
        };
      }
      const data = await api('/api/state');
      applyStatePayload(data);
      if (me?.user?.id) {
        const full = state.users.find((u) => u.id === me.user!.id);
        if (full) state.currentUser = { ...state.currentUser, ...full };
      }
      notify();
      return true;
    } catch {
      setToken(null);
      return false;
    }
  },

  async validateLogin(email: string, password: string) {
    try {
      const data = await api<{
        token: string;
        user: SystemUser;
        tenantId?: string;
      }>('/api/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(data.token);
      state.currentUser = {
        ...data.user,
        tenantId: data.tenantId || (data.user as any).tenantId,
        companyIds: (data.user as any).companyIds || [],
        clientIds: (data.user as any).clientIds || [],
      };
      try {
        const full = await api('/api/state');
        applyStatePayload(full);
        const u = state.users.find((x) => x.id === data.user.id);
        if (u) state.currentUser = { ...state.currentUser, ...u };
      } catch {
        /* state opcional no login */
      }
      notify();
      return { success: true as const, user: state.currentUser };
    } catch (e: any) {
      return { success: false as const, error: e?.message || 'Falha no login' };
    }
  },

  async logout() {
    try {
      await api('/api/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    setToken(null);
    state.currentUser = emptyUser();
    notify();
  },

  // ---- getters ----
  getCompany: () => state.company,
  getCompanies: () => state.companies,
  getActiveCompanyId: () => state.activeCompanyId,
  getActiveCompany: () =>
    state.companies.find((c) => c.id === state.activeCompanyId) || state.company,
  getUsers: () => state.users,
  getCurrentUser: () => state.currentUser,
  getClients: () => state.clients,
  getServices: () => state.services,
  getContracts: () => state.contracts,
  getShifts: () => state.shifts,
  getEquipmentTags: () => state.equipmentTags,
  getLaunchAssets: () => state.launchAssets,
  getTeamMembers: () => state.teamMembers,
  getQuotes: () => state.quotes,
  getWorkOrders: () => state.workOrders,
  getDailyReports: () => state.dailyReports,
  getTimeSheets: () => state.timeSheets,
  getMeasurementBulletins: () => state.measurementBulletins,
  getTransactions: () => state.transactions,

  setActiveCompany(id: string) {
    state.activeCompanyId = id;
    const c = state.companies.find((x) => x.id === id);
    if (c) state.company = c;
    notify();
  },

  // ---- saves ----
  async saveCompany(c: Company) {
    const item = { ...c, id: c.id || uid('emp') };
    await pushEntity('companies', item as any);
    const idx = state.companies.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.companies[idx] = item;
    else state.companies.push(item);
    // Atualiza empresa ativa / padrão para os defaults da proposta
    if (
      item.isDefault ||
      state.companies.length === 1 ||
      item.id === state.activeCompanyId ||
      item.id === state.company?.id
    ) {
      state.company = item;
      state.activeCompanyId = item.id || state.activeCompanyId;
    }
    notify();
  },

  async updateCompany(c: CompanyProfile) {
    await storage.saveCompany(c as Company);
  },

  async saveUser(u: SystemUser) {
    const item = { ...u, id: u.id || uid('usr') };
    await pushEntity('users', item as any);
    const idx = state.users.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.users[idx] = item;
    else state.users.push(item);
    if (state.currentUser.id === item.id) state.currentUser = { ...state.currentUser, ...item };
    notify();
  },

  async deleteUser(id: string) {
    try {
      await deleteEntity('users', id);
      state.users = state.users.filter((u) => u.id !== id);
      notify();
      return { success: true as const };
    } catch (e: any) {
      return { success: false as const, message: e?.message };
    }
  },

  async saveClient(c: Client) {
    const item = { ...c, id: c.id || uid('cli') };
    await pushEntity('clients', item as any);
    const idx = state.clients.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.clients[idx] = item;
    else state.clients.push(item);
    notify();
  },

  async saveService(s: ServiceItem) {
    const item = { ...s, id: s.id || uid('srv') };
    await pushEntity('services', item as any);
    const idx = state.services.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.services[idx] = item;
    else state.services.push(item);
    notify();
  },

  async deleteService(id: string) {
    await deleteEntity('services', id);
    state.services = state.services.filter((x) => x.id !== id);
    notify();
  },

  async saveContract(c: Contract) {
    const item = {
      ...c,
      id: c.id || uid('ctr'),
      shiftId: c.shiftId || (c as any).shift_id || '',
      shiftName: c.shiftName || (c as any).shift_name || '',
      priceItems: c.priceItems || [],
      updatedAt: new Date().toISOString(),
    };
    const idx = state.contracts.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.contracts[idx] = item as Contract;
    else state.contracts.push(item as Contract);
    try {
      await pushEntity('contracts' as any, item as any);
    } catch (e) {
      console.warn('pushEntity contracts failed, fallback /api/state', e);
      await api('/api/state', {
        method: 'PUT',
        body: JSON.stringify({
          contracts: state.contracts,
          shifts: state.shifts,
        }),
      });
    }
    // Garante turno no banco mesmo se o POST individual falhou parcialmente
    try {
      if (item.shiftId) {
        const sh = state.shifts.find((x) => x.id === item.shiftId);
        if (sh) await pushEntity('shifts' as any, sh as any);
      }
    } catch { /* */ }
    notify();
  },

  async saveShift(s: import('../types').ShiftSchedule) {
    const item = {
      ...s,
      id: s.id || uid('shift'),
      name: s.name || 'Turno',
      entryTime: s.entryTime || '07:30',
      exitTime: s.exitTime || '17:30',
      breakMinutes: s.breakMinutes ?? 60,
      overtimePercent: s.overtimePercent ?? 50,
      weekendPercent: s.weekendPercent ?? 100,
      holidayPercent: s.holidayPercent ?? 100,
      nightPercent: s.nightPercent ?? 20,
      nightStart: s.nightStart || '22:00',
      nightEnd: s.nightEnd || '05:00',
      isActive: s.isActive !== false,
      updatedAt: new Date().toISOString(),
      createdAt: s.createdAt || new Date().toISOString(),
    };
    const idx = state.shifts.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.shifts[idx] = item as any;
    else state.shifts.push(item as any);
    let ok = false;
    try {
      await pushEntity('shifts' as any, item as any);
      ok = true;
    } catch (e) {
      console.warn('pushEntity shifts failed', e);
    }
    try {
      await api('/api/state', {
        method: 'PUT',
        body: JSON.stringify({ shifts: state.shifts }),
      });
      ok = true;
    } catch (e) {
      console.warn('PUT /api/state shifts failed', e);
    }
    notify();
    if (!ok) console.error('Turno ficou apenas em memória local');
    return item as any;
  },
  deleteShift(id: string) {
    state.shifts = state.shifts.filter((x) => x.id !== id);
  },

  async saveEquipmentTag(t: EquipmentTag) {
    const item = { ...t, id: t.id || uid('tag') };
    await api('/api/state', {
      method: 'PUT',
      body: JSON.stringify({
        equipmentTags: [...state.equipmentTags.filter((x) => x.id !== item.id), item],
      }),
    });
    const idx = state.equipmentTags.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.equipmentTags[idx] = item;
    else state.equipmentTags.push(item);
    notify();
  },

  async saveLaunchAsset(a: LaunchAsset) {
    const item = { ...a, id: a.id || uid('la') };
    await api('/api/state', {
      method: 'PUT',
      body: JSON.stringify({
        launchAssets: [...state.launchAssets.filter((x) => x.id !== item.id), item],
      }),
    });
    const idx = state.launchAssets.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.launchAssets[idx] = item;
    else state.launchAssets.push(item);
    notify();
  },

  async deleteLaunchAsset(id: string) {
    state.launchAssets = state.launchAssets.filter((x) => x.id !== id);
    await api('/api/state', {
      method: 'PUT',
      body: JSON.stringify({ launchAssets: state.launchAssets }),
    });
    notify();
  },

  async saveTeamMember(m: TeamMember) {
    const item = { ...m, id: m.id || uid('tm') };
    await api('/api/state', {
      method: 'PUT',
      body: JSON.stringify({
        teamMembers: [...state.teamMembers.filter((x) => x.id !== item.id), item],
      }),
    });
    const idx = state.teamMembers.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.teamMembers[idx] = item;
    else state.teamMembers.push(item);
    notify();
  },

  async deleteTeamMember(id: string) {
    state.teamMembers = state.teamMembers.filter((x) => x.id !== id);
    await api('/api/state', { method: 'PUT', body: JSON.stringify({ teamMembers: state.teamMembers }) });
    notify();
  },

  async saveQuote(q: Quote) {
    const item = { ...q, id: q.id || uid('q') };
    await pushEntity('quotes', item as any);
    const idx = state.quotes.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.quotes[idx] = item;
    else state.quotes.push(item);
    notify();
  },

  async deleteQuote(id: string) {
    await deleteEntity('quotes', id);
    state.quotes = state.quotes.filter((x) => x.id !== id);
    notify();
  },

  async saveWorkOrder(w: WorkOrder) {
    const item = { ...w, id: w.id || uid('os') };
    const idx = state.workOrders.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.workOrders[idx] = item;
    else state.workOrders.push(item);
    notify();
    await pushEntity('work_orders', item as any);
  },

  async deleteWorkOrder(id: string) {
    await deleteEntity('work_orders', id);
    state.workOrders = state.workOrders.filter((x) => x.id !== id);
    notify();
  },

  async saveDailyReport(r: DailyReport) {
    const item = { ...r, id: r.id || uid('rdo') };
    await pushEntity('daily_reports', item as any);
    const idx = state.dailyReports.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.dailyReports[idx] = item;
    else state.dailyReports.push(item);
    notify();
  },

  async deleteDailyReport(id: string) {
    await deleteEntity('daily_reports', id);
    state.dailyReports = state.dailyReports.filter((x) => x.id !== id);
    notify();
  },

  async saveTimeSheet(t: TimeSheetReport) {
    const item = { ...t, id: t.id || uid('dht') };
    await pushEntity('time_sheets', item as any);
    const idx = state.timeSheets.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.timeSheets[idx] = item;
    else state.timeSheets.push(item);
    notify();
  },

  async deleteTimeSheet(id: string) {
    await deleteEntity('time_sheets', id);
    state.timeSheets = state.timeSheets.filter((x) => x.id !== id);
    notify();
  },

  async saveMeasurementBulletin(b: MeasurementBulletin) {
    const item = { ...b, id: b.id || uid('bm') };
    await pushEntity('measurement_bulletins', item as any);
    const idx = state.measurementBulletins.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.measurementBulletins[idx] = item;
    else state.measurementBulletins.push(item);
    notify();
  },

  async deleteMeasurementBulletin(id: string) {
    await deleteEntity('measurement_bulletins', id);
    state.measurementBulletins = state.measurementBulletins.filter((x) => x.id !== id);
    notify();
  },

  async saveTransaction(t: Transaction) {
    const item = { ...t, id: t.id || uid('tx') };
    await pushEntity('transactions', item as any);
    const idx = state.transactions.findIndex((x) => x.id === item.id);
    if (idx >= 0) state.transactions[idx] = item;
    else state.transactions.push(item);
    notify();
  },

  async deleteTransaction(id: string) {
    await deleteEntity('transactions', id);
    state.transactions = state.transactions.filter((x) => x.id !== id);
    notify();
  },


  convertQuoteToWorkOrder(quoteId: string, technicianName?: string): WorkOrder | null {
    const q = state.quotes.find((x) => x.id === quoteId || x.number === quoteId);
    if (!q) return null;
    if (q.convertedWorkOrderId) {
      const existing = state.workOrders.find((w) => w.id === q.convertedWorkOrderId);
      if (existing) return existing;
    }
    const year = new Date().getFullYear();
    const seq = String(state.workOrders.length + 1).padStart(3, '0');
    const osNumber = `OS-${year}-${seq}`;
    const osId = `os_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const order: WorkOrder = {
      id: osId,
      number: osNumber,
      quoteId: q.id,
      clientId: q.clientId,
      clientName: q.clientName,
      clientPhone: q.clientPhone,
      clientDocument: q.clientDocument,
      title: q.title || `OS a partir de ${q.number || q.id}`,
      technician: technicianName || '',
      priority: 'medium',
      status: 'pending',
      startDate: new Date().toISOString().split('T')[0],
      expectedEndDate: '',
      location: (q as any).clientAddress || '',
      contractNumber: q.contractNumber,
      projectName: q.projectName,
      projectCode: q.projectCode,
      companyId: q.companyId,
      requesterId: q.requesterId,
      requesterName: q.requesterName,
      requesterRole: q.requesterRole,
      requesterPhone: q.requesterPhone,
      items: Array.isArray(q.items) ? (q.items as any[]).map((it: any) => ({ ...it })) : [],
      materials: Array.isArray(q.materials) ? (q.materials as any[]).map((it: any) => ({ ...it })) : [],
      checklist: [],
      serviceNotes: q.notes || '',
      totalPrice: q.totalAmount || 0,
      totalCost: q.totalCost || 0,
      paymentStatus: 'unpaid',
      history: [
        {
          id: `h_${Date.now()}`,
          date: new Date().toISOString(),
          user: technicianName || 'Sistema',
          action: `Gerada a partir da proposta ${q.number || q.id}`,
        },
      ],
      createdAt: new Date().toISOString(),
    };
    // local state
    state.workOrders = [...state.workOrders, order];
    const qi = state.quotes.findIndex((x) => x.id === q.id);
    if (qi >= 0) {
      state.quotes[qi] = {
        ...state.quotes[qi],
        convertedWorkOrderId: order.id,
        status: state.quotes[qi].status === 'draft' ? 'approved' : state.quotes[qi].status,
      };
    }
    notify();
    // persist (fire and forget)
    void this.saveWorkOrder(order);
    void this.saveQuote(state.quotes[qi] || { ...q, convertedWorkOrderId: order.id });
    return order;
  },

  // ---- backup ----
  /** Snapshot em memória (fallback). Preferir exportBackupFromServer(). */
  exportBackupJson() {
    return JSON.stringify(
      {
        version: 3,
        format: 'autogestao-full-backup',
        exportedAt: new Date().toISOString(),
        company: state.company,
        companies: state.companies,
        activeCompanyId: state.activeCompanyId,
        users: state.users.map(({ password, ...u }) => u),
        clients: state.clients,
        services: state.services,
        contracts: state.contracts,
        shifts: state.shifts,
        equipmentTags: state.equipmentTags,
        launchAssets: state.launchAssets,
        teamMembers: state.teamMembers,
        quotes: state.quotes,
        workOrders: state.workOrders,
        dailyReports: state.dailyReports,
        timeSheets: state.timeSheets,
        measurementBulletins: state.measurementBulletins,
        transactions: state.transactions,
        counts: {
          companies: state.companies.length,
          users: state.users.length,
          clients: state.clients.length,
          services: state.services.length,
          contracts: state.contracts.length,
          equipmentTags: state.equipmentTags.length,
          launchAssets: state.launchAssets.length,
          teamMembers: state.teamMembers.length,
          quotes: state.quotes.length,
          workOrders: state.workOrders.length,
          dailyReports: state.dailyReports.length,
          timeSheets: state.timeSheets.length,
          measurementBulletins: state.measurementBulletins.length,
          transactions: state.transactions.length,
        },
      },
      null,
      2,
    );
  },

  /** Backup completo lido direto do SQLite no servidor (recomendado). */
  async exportBackupFromServer(): Promise<{ json: string; counts?: Record<string, number> }> {
    const data = await api('/api/backup/json');
    return {
      json: JSON.stringify(data, null, 2),
      counts: (data && data.counts) || undefined,
    };
  },

  async restoreBackup(jsonContent: string) {
    try {
      const data = JSON.parse(jsonContent);
      const result = await api('/api/state', { method: 'PUT', body: JSON.stringify(data) });
      const full = await api('/api/state');
      applyStatePayload(full);
      return {
        success: true as const,
        imported: result?.result?.imported || result?.imported,
      };
    } catch (e: any) {
      return { success: false as const, message: e?.message || 'Falha ao restaurar' };
    }
  },

  async resetToProduction() {
    // no-op seguro: recarrega estado do servidor
    const full = await api('/api/state');
    applyStatePayload(full);
  },

  // ---- CSV helpers ----
  exportClientsCSV: () => toCSV(state.clients as any),
  exportDailyReportsCSV: () => toCSV(state.dailyReports as any),
  exportTimeSheetsCSV: () => toCSV(state.timeSheets as any),
  exportMeasurementBulletinsCSV: () => toCSV(state.measurementBulletins as any),
  exportWorkOrdersCSV: () => toCSV(state.workOrders as any),
  exportTransactionsCSV: () => toCSV(state.transactions as any),
  exportCompaniesCSV: () => toCSV(state.companies as any),
  exportUsersCSV: () => toCSV(state.users.map(({ password, ...u }) => u) as any),
};
