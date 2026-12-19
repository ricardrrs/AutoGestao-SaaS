import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Users,
  RefreshCw,
  Search,
  Shield,
  LogOut,
  AlertTriangle,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  XCircle,
  Loader2,
  ChevronRight,
} from 'lucide-react';
import {
  platformApi,
  type PlatformStats,
  type PlatformTenant,
} from '../services/platformApi';

interface Props {
  user: { name?: string; email?: string };
  onLogout: () => void;
}

const STATUS_LABEL: Record<string, { label: string; className: string }> = {
  active: { label: 'Ativo', className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  trial: { label: 'Trial', className: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  past_due: { label: 'Inadimplente', className: 'bg-orange-500/15 text-orange-300 border-orange-500/30' },
  cancelled: { label: 'Cancelado', className: 'bg-neutral-500/15 text-neutral-300 border-neutral-500/30' },
  suspended: { label: 'Suspenso', className: 'bg-red-500/15 text-red-300 border-red-500/30' },
};

function StatusBadge({ status }: { status?: string }) {
  const s = STATUS_LABEL[status || ''] || {
    label: status || '—',
    className: 'bg-neutral-800 text-neutral-400 border-neutral-700',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${s.className}`}>
      {s.label}
    </span>
  );
}

export const PlatformAdminView: React.FC<Props> = ({ user, onLogout }) => {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [tenants, setTenants] = useState<PlatformTenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<any | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, t] = await Promise.all([
        platformApi.stats(),
        platformApi.listTenants({
          status: statusFilter || undefined,
          q: q || undefined,
        }),
      ]);
      setStats(s);
      setTenants(t);
    } catch (err: any) {
      setError(err?.message || 'Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (id: string) => {
    try {
      const detail = await platformApi.getTenant(id);
      setSelected(detail);
    } catch (err: any) {
      showToast(err?.message || 'Falha ao abrir tenant');
    }
  };

  const changeStatus = async (id: string, status: string) => {
    setActionLoading(`${id}:${status}`);
    try {
      await platformApi.setStatus(id, status);
      showToast(`Status alterado para ${status}`);
      await load();
      if (selected?.id === id) {
        const detail = await platformApi.getTenant(id);
        setSelected(detail);
      }
    } catch (err: any) {
      showToast(err?.message || 'Falha ao alterar status');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0c10] text-neutral-100 font-sans flex flex-col">
      {/* Header */}
      <header className="border-b border-neutral-800 bg-neutral-950/80 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/40 flex items-center justify-center text-violet-300">
            <Shield className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-sm font-bold">Consola da Plataforma</h1>
            <p className="text-[10px] text-neutral-500">{user.email || 'Super-admin'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-neutral-700 hover:bg-neutral-800"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Atualizar
          </button>
          <button
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-red-500/30 text-red-300 hover:bg-red-950/40"
          >
            <LogOut className="w-3.5 h-3.5" /> Sair
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-950/30 text-red-200 text-sm p-3 flex gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            {error}
          </div>
        )}

        {/* KPI cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Tenants', value: stats?.tenants_total, icon: Building2 },
            { label: 'Ativos', value: stats?.tenants_active, icon: CheckCircle2 },
            { label: 'Trial', value: stats?.tenants_trial, icon: PlayCircle },
            { label: 'Inadimplentes', value: stats?.tenants_past_due, icon: AlertTriangle },
            { label: 'Cancelados', value: stats?.tenants_cancelled, icon: XCircle },
            { label: 'Usuários', value: stats?.users_total, icon: Users },
          ].map((k) => (
            <div key={k.label} className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-3">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-neutral-500 font-semibold">
                <k.icon className="w-3 h-3" />
                {k.label}
              </div>
              <p className="text-xl font-bold mt-1 tabular-nums">
                {loading && stats == null ? '—' : k.value ?? 0}
              </p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por nome, e-mail, CNPJ…"
              className="w-full rounded-xl border border-neutral-700 bg-neutral-950 pl-10 pr-3 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-neutral-700 bg-neutral-950 px-3 py-2.5 text-sm focus:border-violet-500 focus:outline-none"
          >
            <option value="">Todos os status</option>
            <option value="active">Ativo</option>
            <option value="trial">Trial</option>
            <option value="past_due">Inadimplente</option>
            <option value="suspended">Suspenso</option>
            <option value="cancelled">Cancelado</option>
          </select>
        </div>

        {/* Table */}
        <div className="rounded-2xl border border-neutral-800 overflow-hidden bg-neutral-900/50">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wide text-neutral-500 border-b border-neutral-800 bg-neutral-950/50">
                  <th className="px-4 py-3 font-semibold">Empresa</th>
                  <th className="px-4 py-3 font-semibold">Plano</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Usuários</th>
                  <th className="px-4 py-3 font-semibold">Criado</th>
                  <th className="px-4 py-3 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {loading && tenants.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                      <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
                      Carregando…
                    </td>
                  </tr>
                ) : tenants.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-neutral-500 text-xs">
                      Nenhum tenant encontrado
                    </td>
                  </tr>
                ) : (
                  tenants.map((t) => (
                    <tr key={t.id} className="border-b border-neutral-800/80 hover:bg-neutral-800/30">
                      <td className="px-4 py-3">
                        <button
                          onClick={() => openDetail(t.id)}
                          className="text-left hover:text-violet-300 transition-colors"
                        >
                          <div className="font-semibold text-neutral-100 flex items-center gap-1">
                            {t.name}
                            <ChevronRight className="w-3.5 h-3.5 text-neutral-600" />
                          </div>
                          <div className="text-[11px] text-neutral-500">{t.email || '—'}</div>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs text-neutral-300">
                        {t.plan_name || t.plan_code || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={t.status} />
                      </td>
                      <td className="px-4 py-3 tabular-nums text-xs">{t.users_count ?? 0}</td>
                      <td className="px-4 py-3 text-[11px] text-neutral-500">
                        {t.created_at ? new Date(t.created_at).toLocaleDateString('pt-BR') : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          {t.status !== 'active' && (
                            <button
                              title="Ativar"
                              disabled={!!actionLoading}
                              onClick={() => changeStatus(t.id, 'active')}
                              className="p-1.5 rounded-lg border border-emerald-500/30 text-emerald-300 hover:bg-emerald-950/40 disabled:opacity-40"
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {t.status !== 'suspended' && (
                            <button
                              title="Suspender"
                              disabled={!!actionLoading}
                              onClick={() => changeStatus(t.id, 'suspended')}
                              className="p-1.5 rounded-lg border border-red-500/30 text-red-300 hover:bg-red-950/40 disabled:opacity-40"
                            >
                              <PauseCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={() => setSelected(null)}>
          <div
            className="w-full max-w-md h-full bg-neutral-950 border-l border-neutral-800 overflow-y-auto p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-bold text-lg">{selected.name}</h2>
                <p className="text-xs text-neutral-500">{selected.email}</p>
              </div>
              <StatusBadge status={selected.status} />
            </div>

            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-neutral-900 border border-neutral-800 p-2.5">
                <dt className="text-neutral-500">Plano</dt>
                <dd className="font-semibold mt-0.5">{selected.plan_name || selected.plan_code || '—'}</dd>
              </div>
              <div className="rounded-lg bg-neutral-900 border border-neutral-800 p-2.5">
                <dt className="text-neutral-500">Assinatura</dt>
                <dd className="font-semibold mt-0.5">{selected.subscription_status || '—'}</dd>
              </div>
              <div className="rounded-lg bg-neutral-900 border border-neutral-800 p-2.5">
                <dt className="text-neutral-500">Clientes CRM</dt>
                <dd className="font-semibold mt-0.5">{selected.clients_count ?? 0}</dd>
              </div>
              <div className="rounded-lg bg-neutral-900 border border-neutral-800 p-2.5">
                <dt className="text-neutral-500">OS</dt>
                <dd className="font-semibold mt-0.5">{selected.work_orders_count ?? 0}</dd>
              </div>
              <div className="rounded-lg bg-neutral-900 border border-neutral-800 p-2.5 col-span-2">
                <dt className="text-neutral-500">Stripe customer</dt>
                <dd className="font-mono text-[11px] mt-0.5 break-all">{selected.stripe_customer_id || '—'}</dd>
              </div>
            </dl>

            <div>
              <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-wide mb-2">Usuários</h3>
              <ul className="space-y-1.5">
                {(selected.users || []).map((u: any) => (
                  <li key={u.id} className="text-xs rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 flex justify-between gap-2">
                    <span>
                      <span className="font-semibold text-neutral-200">{u.name}</span>
                      <span className="text-neutral-500 block">{u.email}</span>
                    </span>
                    <span className="text-neutral-400 shrink-0">{u.role}</span>
                  </li>
                ))}
                {!(selected.users || []).length && (
                  <li className="text-xs text-neutral-500">Nenhum usuário</li>
                )}
              </ul>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                onClick={() => changeStatus(selected.id, 'active')}
                className="flex-1 text-xs font-bold py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500"
              >
                Ativar
              </button>
              <button
                onClick={() => changeStatus(selected.id, 'suspended')}
                className="flex-1 text-xs font-bold py-2.5 rounded-xl bg-red-600/90 hover:bg-red-500"
              >
                Suspender
              </button>
              <button
                onClick={() => changeStatus(selected.id, 'cancelled')}
                className="flex-1 text-xs font-bold py-2.5 rounded-xl border border-neutral-700 hover:bg-neutral-800"
              >
                Cancelar
              </button>
            </div>

            <button onClick={() => setSelected(null)} className="w-full text-xs text-neutral-500 hover:text-neutral-300 py-2">
              Fechar
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-lg bg-neutral-900 border border-neutral-700 px-3 py-2.5 text-xs shadow-2xl">
          <CheckCircle2 className="w-4 h-4 text-violet-400" />
          {toast}
        </div>
      )}
    </div>
  );
};
