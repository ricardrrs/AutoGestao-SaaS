/**
 * Cliente HTTP para endpoints SaaS (signup + billing).
 * Independente do storage legado — usa fetch direto na API.
 */

const API_BASE = (import.meta as any)?.env?.VITE_API_URL || '';

function authHeaders(): HeadersInit {
  const token =
    localStorage.getItem('autogestao_token') ||
    sessionStorage.getItem('autogestao_token') ||
    localStorage.getItem('token') ||
    '';
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function parseJson(res: Response) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { error: text || res.statusText };
  }
}

export interface Plan {
  id: string;
  code: string;
  name: string;
  description?: string;
  price_cents: number;
  currency: string;
  interval: string;
  max_users: number;
  max_companies: number;
  max_clients: number;
  features: string[] | string;
  is_active: number;
  sort_order: number;
}

export interface BillingSummary {
  tenant: {
    id: string;
    name: string;
    slug?: string;
    status: string;
    trial_ends_at?: string;
    plan_id?: string;
    email?: string;
  } | null;
  subscription: {
    id?: string;
    status?: string;
    plan_code?: string;
    plan_name?: string;
    price_cents?: number;
    max_users?: number;
    max_companies?: number;
    max_clients?: number;
    current_period_end?: string;
    cancel_at_period_end?: number;
  } | null;
  is_active: boolean;
  status_reason: string;
  users_count: number;
  stripe_enabled: boolean;
  publishable_key?: string | null;
  plans: Plan[];
}

export interface SignupPayload {
  companyName: string;
  name: string;
  email: string;
  password: string;
  document?: string;
  phone?: string;
}

export interface SignupResult {
  token: string;
  tenant: Record<string, unknown>;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    tenantId?: string;
    isOwner?: boolean;
  };
  message?: string;
  error?: string;
}

function persistToken(token: string) {
  try {
    localStorage.setItem('autogestao_token', token);
  } catch {
    /* ignore */
  }
}

export const billingApi = {
  async signup(payload: SignupPayload): Promise<SignupResult> {
    const res = await fetch(`${API_BASE}/api/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await parseJson(res);
    if (!res.ok) {
      throw new Error(data.error || 'Falha ao criar conta');
    }
    if (data.token) persistToken(data.token);
    return data as SignupResult;
  },

  async getBilling(): Promise<BillingSummary> {
    const res = await fetch(`${API_BASE}/api/billing`, {
      method: 'GET',
      headers: authHeaders(),
    });
    const data = await parseJson(res);
    if (!res.ok) {
      throw new Error(data.error || 'Falha ao carregar assinatura');
    }
    return data as BillingSummary;
  },

  async listPlans(): Promise<Plan[]> {
    const res = await fetch(`${API_BASE}/api/billing/plans`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    const data = await parseJson(res);
    if (!res.ok) {
      throw new Error(data.error || 'Falha ao listar planos');
    }
    return (data.plans || []) as Plan[];
  },

  async createCheckout(planCode: string): Promise<{ url: string; session_id?: string }> {
    const res = await fetch(`${API_BASE}/api/billing/checkout`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ planCode }),
    });
    const data = await parseJson(res);
    if (!res.ok) {
      throw new Error(data.error || 'Falha ao iniciar checkout');
    }
    return data;
  },

  async openPortal(): Promise<{ url: string }> {
    const res = await fetch(`${API_BASE}/api/billing/portal`, {
      method: 'POST',
      headers: authHeaders(),
    });
    const data = await parseJson(res);
    if (!res.ok) {
      throw new Error(data.error || 'Falha ao abrir portal de cobrança');
    }
    return data;
  },
};

export function formatPriceBRL(cents: number): string {
  if (!cents || cents <= 0) return 'Sob consulta';
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function daysUntil(isoDate?: string | null): number | null {
  if (!isoDate) return null;
  const end = new Date(isoDate).getTime();
  if (Number.isNaN(end)) return null;
  const diff = end - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function statusLabel(status?: string, reason?: string): { label: string; tone: 'ok' | 'warn' | 'bad' } {
  const s = (status || reason || '').toLowerCase();
  if (s === 'active' || s === 'ok') return { label: 'Ativa', tone: 'ok' };
  if (s === 'trial' || s === 'trialing') return { label: 'Período de teste', tone: 'warn' };
  if (s === 'trial_expired') return { label: 'Trial expirado', tone: 'bad' };
  if (s === 'past_due') return { label: 'Pagamento pendente', tone: 'bad' };
  if (s === 'cancelled' || s === 'canceled') return { label: 'Cancelada', tone: 'bad' };
  if (s === 'suspended') return { label: 'Suspensa', tone: 'bad' };
  return { label: status || reason || 'Desconhecido', tone: 'warn' };
}
