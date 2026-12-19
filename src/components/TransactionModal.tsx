import React, { useState } from 'react';
import { Transaction, WorkOrder } from '../types';
import { X, DollarSign } from 'lucide-react';

interface TransactionModalProps {
  transaction?: Transaction | null;
  workOrders?: WorkOrder[];
  onClose: () => void;
  onSave: (tx: Transaction) => void | Promise<void>;
}

const fieldCls =
  'w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#1d2d3e] placeholder-[#89919a] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none';
const labelCls = 'text-xs font-medium text-[#556b82]';

const INCOME_CATEGORIES = [
  { value: 'servico_os', label: 'Receita de OS' },
  { value: 'orcamento_sinal', label: 'Sinal de Orçamento' },
  { value: 'outros', label: 'Outros (Receita)' },
];

const EXPENSE_CATEGORIES = [
  { value: 'insumos_materiais', label: 'Insumos & Materiais' },
  { value: 'salarios_equipe', label: 'Mão de Obra / Equipe' },
  { value: 'transporte_combustivel', label: 'Transporte & Frotas' },
  { value: 'ferramentas_maquinas', label: 'Ferramental' },
  { value: 'impostos', label: 'Tributos & Impostos' },
  { value: 'aluguel_fixo', label: 'Custos Fixos / Galpão' },
  { value: 'outros', label: 'Outros (Despesa)' },
];

const PAYMENT_METHODS = [
  'Pix',
  'Boleto',
  'Transferência',
  'Dinheiro',
  'Cartão',
  'Cheque',
  'Outro',
];

export const TransactionModal: React.FC<TransactionModalProps> = ({
  transaction,
  workOrders = [],
  onClose,
  onSave,
}) => {
  const isEditing = Boolean(transaction?.id);
  const [formTab, setFormTab] = useState<'geral' | 'vinculos'>('geral');

  const [type, setType] = useState<'income' | 'expense'>(
    (transaction?.type as 'income' | 'expense') || 'income',
  );
  const [description, setDescription] = useState(transaction?.description || '');
  const [amount, setAmount] = useState<string>(
    transaction?.amount != null ? String(transaction.amount) : '',
  );
  const [category, setCategory] = useState(
    transaction?.category || (type === 'income' ? 'servico_os' : 'insumos_materiais'),
  );
  const [date, setDate] = useState(
    (transaction?.date || new Date().toISOString()).slice(0, 10),
  );
  const [status, setStatus] = useState<'paid' | 'pending'>(
    (transaction?.status as 'paid' | 'pending') || 'pending',
  );
  const [paymentMethod, setPaymentMethod] = useState(transaction?.paymentMethod || 'Pix');
  const [relatedWorkOrderId, setRelatedWorkOrderId] = useState(
    transaction?.relatedWorkOrderId || '',
  );
  const [clientName, setClientName] = useState(transaction?.clientName || '');
  const [notes, setNotes] = useState((transaction as any)?.notes || '');
  const [saving, setSaving] = useState(false);

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (next: 'income' | 'expense') => {
    setType(next);
    const list = next === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!list.some((c) => c.value === category)) {
      setCategory(list[0].value);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = parseFloat(String(amount).replace(',', '.')) || 0;
    if (!description.trim() || value <= 0) return;

    const wo = workOrders.find((w) => w.id === relatedWorkOrderId);
    setSaving(true);
    try {
      await onSave({
        id: transaction?.id || `tx_${Date.now().toString(36)}`,
        type,
        description: description.trim(),
        amount: value,
        category,
        date,
        status,
        paymentMethod,
        relatedWorkOrderId: relatedWorkOrderId || undefined,
        clientId: wo?.clientId || transaction?.clientId,
        clientName: clientName.trim() || wo?.clientName || transaction?.clientName || '',
        notes: notes.trim() || undefined,
        createdAt: transaction?.createdAt || new Date().toISOString(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 overflow-y-auto">
      <div className="w-full max-w-xl my-6 bg-[#f5f6f7] rounded-xl border border-[#d9dde1] shadow-xl flex flex-col max-h-[92vh]">
        <div className="bg-white border-b border-[#d9dde1] px-4 sm:px-5 py-3 shrink-0 rounded-t-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[var(--sap-brand-soft,#e8f3ff)] text-[var(--sap-brand,#0070f2)] border border-[var(--sap-brand,#0070f2)]/20">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#1d2d3e]">
                  {isEditing ? 'Alterar lançamento' : 'Novo lançamento'}
                </h2>
                <p className="text-xs text-[#6a6d70]">Contas a pagar / a receber</p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-[#6a6d70] hover:bg-[#eaecee]">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="bg-white border-b border-[#d9dde1] px-4 flex gap-1 shrink-0">
          {(
            [
              ['geral', 'Dados gerais'],
              ['vinculos', 'Vínculos'],
            ] as const
          ).map(([tid, lab]) => (
            <button
              key={tid}
              type="button"
              onClick={() => setFormTab(tid)}
              className={`px-3 py-2.5 text-sm font-semibold border-b-2 ${
                formTab === tid
                  ? 'border-[var(--sap-brand,#0070f2)] text-[var(--sap-brand,#0070f2)]'
                  : 'border-transparent text-[#6a6d70]'
              }`}
            >
              {lab}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-3">
          {formTab === 'geral' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleTypeChange('income')}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                    type === 'income'
                      ? 'border-[var(--sap-positive,#256f3a)] bg-[color-mix(in_srgb,var(--sap-positive,#256f3a)_12%,white)] text-[var(--sap-positive,#256f3a)]'
                      : 'border-[#d9dde1] bg-white text-[#556b82]'
                  }`}
                >
                  Receita
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeChange('expense')}
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                    type === 'expense'
                      ? 'border-[var(--sap-negative,#aa0808)] bg-[color-mix(in_srgb,var(--sap-negative,#aa0808)_10%,white)] text-[var(--sap-negative,#aa0808)]'
                      : 'border-[#d9dde1] bg-white text-[#556b82]'
                  }`}
                >
                  Despesa
                </button>
              </div>

              <div className="space-y-1">
                <label className={labelCls}>Descrição *</label>
                <input
                  required
                  className={fieldCls}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex.: Pagamento parcial OS 0123"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className={labelCls}>Valor (R$) *</label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    className={fieldCls + ' font-mono'}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0,00"
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Data</label>
                  <input type="date" className={fieldCls} value={date} onChange={(e) => setDate(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Categoria</label>
                  <select className={fieldCls} value={category} onChange={(e) => setCategory(e.target.value)}>
                    {categories.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Status</label>
                  <select
                    className={fieldCls}
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'paid' | 'pending')}
                  >
                    <option value="pending">Pendente</option>
                    <option value="paid">Pago / Recebido</option>
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className={labelCls}>Forma de pagamento</label>
                  <select className={fieldCls} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {formTab === 'vinculos' && (
            <div className="space-y-3">
              <div className="space-y-1">
                <label className={labelCls}>Ordem de Serviço relacionada</label>
                <select
                  className={fieldCls}
                  value={relatedWorkOrderId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setRelatedWorkOrderId(id);
                    const wo = workOrders.find((w) => w.id === id);
                    if (wo?.clientName) setClientName(wo.clientName);
                  }}
                >
                  <option value="">— Nenhuma —</option>
                  {workOrders.map((w) => (
                    <option key={w.id} value={w.id}>
                      {(w.number || w.id) + (w.clientName ? ` — ${w.clientName}` : '')}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className={labelCls}>Cliente</label>
                <input className={fieldCls} value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Nome do cliente" />
              </div>
              <div className="space-y-1">
                <label className={labelCls}>Observações</label>
                <textarea
                  rows={3}
                  className={fieldCls}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Notas internas..."
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[#d9dde1]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#d9dde1] bg-white text-[#32363a]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--sap-brand,#0070f2)] text-white disabled:opacity-60"
            >
              {saving ? 'Gravando…' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
