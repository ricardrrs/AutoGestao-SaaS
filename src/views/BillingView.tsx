import React, { useEffect, useState, useCallback } from 'react';
import {
  CreditCard,
  Check,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Crown,
  Zap,
  Building2,
  Users,
  Shield,
  Loader2,
} from 'lucide-react';
import {
  billingApi,
  formatPriceBRL,
  daysUntil,
  statusLabel,
  type BillingSummary,
  type Plan,
} from '../services/billingApi';

interface BillingViewProps {
  onToast?: (msg: string) => void;
}

function normalizeFeatures(features: Plan['features']): string[] {
  if (Array.isArray(features)) return features;
  if (typeof features === 'string') {
    try {
      const parsed = JSON.parse(features);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export const BillingView: React.FC<BillingViewProps> = ({ onToast }) => {
  const [data, setData] = useState<BillingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const summary = await billingApi.getBilling();
      setData(summary);
    } catch (err: any) {
      setError(err?.message || 'Erro ao carregar dados de assinatura');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // Feedback de retorno do Stripe Checkout
    const params = new URLSearchParams(window.location.search);
    if (params.get('success') === '1') {
      onToast?.('Pagamento confirmado! Atualizando assinatura…');
      // limpa querystring sem recarregar
      window.history.replaceState({}, '', window.location.pathname);
      setTimeout(load, 1500);
    } else if (params.get('cancelled') === '1') {
      onToast?.('Checkout cancelado.');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [load, onToast]);

  const handleCheckout = async (planCode: string) => {
    setActionLoading(planCode);
    try {
      const { url } = await billingApi.createCheckout(planCode);
      if (url) {
        window.location.href = url;
        return;
      }
      onToast?.('URL de checkout não recebida.');
    } catch (err: any) {
      onToast?.(err?.message || 'Falha ao iniciar checkout. Verifique se o Stripe está configurado.');
    } finally {
      setActionLoading(null);
    }
  };

  const handlePortal = async () => {
    setActionLoading('portal');
    try {
      const { url } = await billingApi.openPortal();
      if (url) {
        window.location.href = url;
        return;
      }
      onToast?.('Portal indisponível.');
    } catch (err: any) {
      onToast?.(err?.message || 'Abra o checkout de um plano pago antes de usar o portal.');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-neutral-400 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">Carregando assinatura…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto mt-10 p-6 rounded-2xl border border-red-500/30 bg-red-950/20 text-red-200 space-y-3">
        <div className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="w-5 h-5" />
          Não foi possível carregar a assinatura
        </div>
        <p className="text-sm text-red-300/90">{error}</p>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-100"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Tentar novamente
        </button>
      </div>
    );
  }

  const tenant = data?.tenant;
  const sub = data?.subscription;
  const status = statusLabel(tenant?.status, data?.status_reason);
  const trialDays = daysUntil(tenant?.trial_ends_at);
  const currentCode = (sub?.plan_code || 'trial').toLowerCase();
  const plans = (data?.plans || []).filter((p) => p.code !== 'trial');

  const toneClasses =
    status.tone === 'ok'
      ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300'
      : status.tone === 'bad'
        ? 'border-red-500/30 bg-red-950/30 text-red-300'
        : 'border-amber-500/30 bg-amber-950/30 text-amber-300';

  return (
    <div className="max-w-5xl mx-auto space-y-6 p-1">
      {/* Header status */}
      <div className="rounded-2xl border border-neutral-800 bg-neutral-900/80 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-neutral-100 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-amber-400" />
              Assinatura & Cobrança
            </h2>
            <p className="text-xs text-neutral-400">
              {tenant?.name || 'Sua empresa'} · gerencie plano, faturas e método de pagamento
            </p>
          </div>
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${toneClasses}`}>
            {status.tone === 'ok' ? <Shield className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
            {status.label}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-neutral-950/60 border border-neutral-800 p-3">
            <p className="text-[10px] uppercase tracking-wide text-neutral-500 font-semibold">Plano</p>
            <p className="text-sm font-bold text-neutral-100 mt-1">
              {sub?.plan_name || currentCode || '—'}
            </p>
          </div>
          <div className="rounded-xl bg-neutral-950/60 border border-neutral-800 p-3">
            <p className="text-[10px] uppercase tracking-wide text-neutral-500 font-semibold">Usuários</p>
            <p className="text-sm font-bold text-neutral-100 mt-1 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-neutral-400" />
              {data?.users_count ?? 0}
              {sub?.max_users ? (
                <span className="text-neutral-500 font-normal">/ {sub.max_users}</span>
              ) : null}
            </p>
          </div>
          <div className="rounded-xl bg-neutral-950/60 border border-neutral-800 p-3">
            <p className="text-[10px] uppercase tracking-wide text-neutral-500 font-semibold">
              {tenant?.status === 'trial' ? 'Trial termina em' : 'Próxima renovação'}
            </p>
            <p className="text-sm font-bold text-neutral-100 mt-1">
              {tenant?.status === 'trial' && trialDays !== null
                ? `${trialDays} dia${trialDays === 1 ? '' : 's'}`
                : sub?.current_period_end
                  ? new Date(sub.current_period_end).toLocaleDateString('pt-BR')
                  : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-neutral-950/60 border border-neutral-800 p-3">
            <p className="text-[10px] uppercase tracking-wide text-neutral-500 font-semibold">Stripe</p>
            <p className="text-sm font-bold text-neutral-100 mt-1">
              {data?.stripe_enabled ? 'Configurado' : 'Não configurado'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            onClick={handlePortal}
            disabled={actionLoading === 'portal' || !data?.stripe_enabled}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-neutral-100 text-neutral-900 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {actionLoading === 'portal' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ExternalLink className="w-3.5 h-3.5" />
            )}
            Gerenciar assinatura
          </button>
          <button
            onClick={load}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-neutral-700 text-neutral-300 hover:bg-neutral-800"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Atualizar
          </button>
        </div>

        {!data?.stripe_enabled && (
          <p className="text-[11px] text-amber-400/90 border border-amber-500/20 rounded-lg px-3 py-2 bg-amber-950/20">
            Stripe ainda não está configurado no servidor (variáveis <code className="font-mono">STRIPE_*</code>).
            O trial funciona normalmente; checkout e portal ficam indisponíveis até a configuração.
          </p>
        )}
      </div>

      {/* Planos */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-neutral-200 px-1">Escolha ou altere seu plano</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((plan) => {
            const features = normalizeFeatures(plan.features);
            const isCurrent = plan.code === currentCode;
            const isPro = plan.code === 'professional';
            const isEnterprise = plan.code === 'enterprise';

            return (
              <div
                key={plan.id}
                className={`relative rounded-2xl border p-5 flex flex-col gap-4 ${
                  isPro
                    ? 'border-amber-500/50 bg-gradient-to-b from-amber-950/40 to-neutral-900 shadow-lg shadow-amber-900/10'
                    : 'border-neutral-800 bg-neutral-900/80'
                }`}
              >
                {isPro && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px] font-bold uppercase tracking-wider bg-amber-500 text-neutral-950 px-2.5 py-0.5 rounded-full">
                    Mais popular
                  </span>
                )}

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {isEnterprise ? (
                      <Crown className="w-4 h-4 text-violet-400" />
                    ) : isPro ? (
                      <Zap className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Building2 className="w-4 h-4 text-neutral-400" />
                    )}
                    <h4 className="font-bold text-neutral-100">{plan.name}</h4>
                  </div>
                  <p className="text-[11px] text-neutral-400 leading-relaxed">{plan.description}</p>
                </div>

                <div>
                  <p className="text-2xl font-extrabold text-neutral-50 tracking-tight">
                    {formatPriceBRL(plan.price_cents)}
                    {plan.price_cents > 0 && (
                      <span className="text-xs font-medium text-neutral-400 ml-1">/mês</span>
                    )}
                  </p>
                </div>

                <ul className="space-y-1.5 flex-1">
                  {features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-neutral-300">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                  <li className="flex items-start gap-2 text-xs text-neutral-400">
                    <Users className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      {plan.max_users === 0 ? 'Usuários ilimitados' : `Até ${plan.max_users} usuários`}
                    </span>
                  </li>
                </ul>

                {isCurrent ? (
                  <button
                    disabled
                    className="w-full py-2.5 rounded-xl text-xs font-bold border border-neutral-700 text-neutral-400 cursor-default"
                  >
                    Plano atual
                  </button>
                ) : isEnterprise ? (
                  <a
                    href={`mailto:comercial@autogestao.com.br?subject=Enterprise%20-%20${encodeURIComponent(tenant?.name || '')}`}
                    className="w-full py-2.5 rounded-xl text-xs font-bold text-center border border-violet-500/40 text-violet-300 hover:bg-violet-950/40 transition-colors"
                  >
                    Falar com comercial
                  </a>
                ) : (
                  <button
                    onClick={() => handleCheckout(plan.code)}
                    disabled={!!actionLoading || !data?.stripe_enabled}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      isPro
                        ? 'bg-amber-500 hover:bg-amber-400 text-neutral-950'
                        : 'bg-neutral-100 hover:bg-white text-neutral-900'
                    }`}
                  >
                    {actionLoading === plan.code ? (
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Redirecionando…
                      </span>
                    ) : tenant?.status === 'trial' || !data?.is_active ? (
                      'Assinar agora'
                    ) : (
                      'Mudar para este plano'
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
