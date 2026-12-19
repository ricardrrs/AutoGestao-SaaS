/**
 * Cliente HTTP — consola super-admin da plataforma SaaS
 */

const API_BASE = (import.meta as any)?.env?.VITE_API_URL || '';
const TOKEN_KEY = 'autogestao_platform_token';

export function getPlatformToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setPlatformToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

function headers(): HeadersInit {
  const token = getPlatformToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function parse(res: Response) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { error: text || res.statusText };
  }
}

export interface PlatformTenant {
  id: string;
  name: string;
  slug?: string;
  document?: string;
  email?: string;
  phone?: string;
  status: string;
  trial_ends_at?: string;
  plan_id?: string;
  plan_code?: string;
  plan_name?: string;
  plan_price_cents?: number;
  subscription_status?: string;
  current_period_end?: string;
  cancel_at_period_end?: number;
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
  users_count?: number;
  clients_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface PlatformStats {
  tenants_total: number;
  tenants_active: number;
  tenants_trial: number;
  tenants_past_due: number;
  tenants_cancelled: number;
  users_total: number;
  plans: Array<{ code: string; name: string; price_cents: number; tenants: number }>;
  recent_tenants: Array<{ id: string; name: string; email?: string; status: string; created_at?: string }>;
}

export const platformApi = {
  async login(email: string, password: string) {
    const res = await fetch(`${API_BASE}/api/platform/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await parse(res);
    if (!res.ok) throw new Error(data.error || 'Falha no login da plataforma');
    if (data.token) setPlatformToken(data.token);
    return data as { token: string; user: any; platform: boolean };
  },

  logout() {
    setPlatformToken(null);
  },

  async me() {
    const res = await fetch(`${API_BASE}/api/platform/me`, { headers: headers() });
    const data = await parse(res);
    if (!res.ok) throw new Error(data.error || 'Sessão inválida');
    return data;
  },

  async stats(): Promise<PlatformStats> {
    const res = await fetch(`${API_BASE}/api/platform/stats`, { headers: headers() });
    const data = await parse(res);
    if (!res.ok) throw new Error(data.error || 'Falha ao carregar métricas');
    return data as PlatformStats;
  },

  async listTenants(params?: { status?: string; q?: string }): Promise<PlatformTenant[]> {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.q) qs.set('q', params.q);
    const url = `${API_BASE}/api/platform/tenants${qs.toString() ? `?${qs}` : ''}`;
    const res = await fetch(url, { headers: headers() });
    const data = await parse(res);
    if (!res.ok) throw new Error(data.error || 'Falha ao listar tenants');
    return (data.tenants || []) as PlatformTenant[];
  },

  async getTenant(id: string) {
    const res = await fetch(`${API_BASE}/api/platform/tenants/${encodeURIComponent(id)}`, {
      headers: headers(),
    });
    const data = await parse(res);
    if (!res.ok) throw new Error(data.error || 'Tenant não encontrado');
    return data;
  },

  async setStatus(id: string, status: string) {
    const res = await fetch(`${API_BASE}/api/platform/tenants/${encodeURIComponent(id)}/status`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ status }),
    });
    const data = await parse(res);
    if (!res.ok) throw new Error(data.error || 'Falha ao alterar status');
    return data;
  },
};
