import React, { useEffect, useState } from 'react';
import { AlertTriangle, Clock, CreditCard, X } from 'lucide-react';
import { billingApi, daysUntil, type BillingSummary } from '../services/billingApi';

interface SubscriptionBannerProps {
  onGoToBilling: () => void;
  /** Se true, só mostra avisos (trial acabando / past_due). Esconde quando tudo ok. */
  onlyWarnings?: boolean;
}

/**
 * Banner global de status da assinatura.
 * - Trial com poucos dias restantes
 * - Trial expirado / past_due / cancelled
 */
export const SubscriptionBanner: React.FC<SubscriptionBannerProps> = ({
  onGoToBilling,
  onlyWarnings = true,
}) => {
  const [summary, setSummary] = useState<BillingSummary | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await billingApi.getBilling();
        if (!cancelled) setSummary(data);
      } catch {
        /* silencioso — banner não bloqueia o app */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (dismissed || !summary?.tenant) return null;

  const status = summary.tenant.status || '';
  const reason = summary.status_reason || '';
  const trialDays = daysUntil(summary.tenant.trial_ends_at);
  const isActive = summary.is_active;

  // Situações que merecem banner
  let variant: 'trial_ending' | 'inactive' | null = null;
  let title = '';
  let message = '';

  if (!isActive || ['past_due', 'cancelled', 'canceled', 'suspended', 'trial_expired'].includes(status) || reason === 'trial_expired') {
    variant = 'inactive';
    if (reason === 'trial_expired' || status === 'trial') {
      title = 'Seu período de teste encerrou';
      message = 'Assine um plano para continuar criando ordens de serviço, RDOs e medições.';
    } else if (status === 'past_due' || reason === 'past_due') {
      title = 'Pagamento pendente';
      message = 'Atualize o método de pagamento para evitar a suspensão da conta.';
    } else {
      title = 'Assinatura inativa';
      message = 'Regularize sua assinatura para liberar o sistema novamente.';
    }
  } else if (status === 'trial' && trialDays !== null && trialDays <= 5) {
    variant = 'trial_ending';
    title =
      trialDays <= 0
        ? 'Último dia do trial'
        : trialDays === 1
          ? 'Resta 1 dia de trial'
          : `Restam ${trialDays} dias de trial`;
    message = 'Escolha um plano antes que o acesso de escrita seja limitado.';
  } else if (!onlyWarnings && status === 'trial') {
    variant = 'trial_ending';
    title = trialDays !== null ? `Trial · ${trialDays} dia${trialDays === 1 ? '' : 's'} restantes` : 'Período de teste';
    message = 'Aproveite todos os recursos. Assine quando quiser.';
  }

  if (!variant) return null;

  const isBad = variant === 'inactive';
  const barClass = isBad
    ? 'bg-red-600 text-white'
    : 'bg-amber-500 text-neutral-950';

  return (
    <div className={`w-full ${barClass} px-3 sm:px-4 py-2.5 text-xs sm:text-sm relative z-40`}>
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
        <div className="flex items-start sm:items-center gap-2 flex-1 min-w-0">
          {isBad ? (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
          ) : (
            <Clock className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
          )}
          <div className="min-w-0">
            <span className="font-bold">{title}</span>
            <span className="opacity-90"> — {message}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onGoToBilling}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              isBad
                ? 'bg-white text-red-700 hover:bg-red-50'
                : 'bg-neutral-950 text-amber-400 hover:bg-neutral-900'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            Ver planos
          </button>
          {!isBad && (
            <button
              onClick={() => setDismissed(true)}
              className="p-1 rounded hover:bg-black/10 opacity-70 hover:opacity-100"
              title="Dispensar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
