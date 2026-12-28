import React, { useState } from 'react';
import { Transaction, WorkOrder, MeasurementBulletin } from '../types';
import { X, DollarSign } from 'lucide-react';

interface TransactionModalProps {
  transaction?: Transaction | null;
  workOrders?: WorkOrder[];
  measurementBulletins?: MeasurementBulletin[];
  onClose: () => void;
  onSave: (tx: Transaction) => void | Promise<void>;
}

const fieldCls =
  'w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2.5 text-sm text-[#1d2d3e] placeholder-[#89919a] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none min-h-[44px]';
const labelCls = 'text-sm font-medium text-[#556b82]';

const INCOME_CATEGORIES = [
  { value: 'servico_os', label: 'Receita de OS / BM' },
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
  measurementBulletins = [],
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
  const [relatedMeasurementBulletinId, setRelatedMeasurementBulletinId] = useState(
    transaction?.relatedMeasurementBulletinId || '',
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

  /** Ao escolher BM, preenche valor líquido, cliente, OS e descrição */
  const applyBulletin = (bmId: string) => {
    setRelatedMeasurementBulletinId(bmId);
    if (!bmId) return;
    const bm = measurementBulletins.find((b) => b.id === bmId);
    if (!bm) return;
    const net = Number(bm.netAmountToInvoice) || Number((bm as any).total) || 0;
    if (net > 0) setAmount(String(net));
    if (bm.clientName) setClientName(bm.clientName);
    if (bm.workOrderId) setRelatedWorkOrderId(bm.workOrderId);
    const bmLabel =
      (bm as any).bulletinNumber ||
      (bm as any).number ||
      bm.id;
    setDescription(
      `Recebimento BM ${bmLabel}${bm.title ? ` — ${bm.title}` : ''}${bm.clientName ? ` (${bm.clientName})` : ''}`,
    );
    setType('income');
    setCategory('servico_os');
    setStatus('pending');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = parseFloat(String(amount).replace(',', '.')) || 0;
    if (!description.trim() || value <= 0) return;

    const wo = workOrders.find((w) => w.id === relatedWorkOrderId);
    const bm = measurementBulletins.find((b) => b.id === relatedMeasurementBulletinId);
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
        relatedWorkOrderId: relatedWorkOrderId || bm?.workOrderId || undefined,
        relatedMeasurementBulletinId: relatedMeasurementBulletinId || undefined,
        clientId: bm?.clientId || wo?.clientId || transaction?.clientId,
        clientName:
          clientName.trim() ||
          bm?.clientName ||
          wo?.clientName ||
          transaction?.clientName ||
          '',
        notes: notes.trim() || undefined,
        createdAt: transaction?.createdAt || new Date().toISOString(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-2 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-xl my-2 sm:my-6 bg-[#f5f6f7] rounded-xl border border-[#d9dde1] shadow-xl flex flex-col max-h-[96vh]">
        <div className="bg-white border-b border-[#d9dde1] px-4 sm:px-5 py-3 shrink-0 rounded-t-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[var(--sap-brand-soft,#e8f3ff)] text-[var(--sap-brand,#0070f2)] border border-[var(--sap-brand,#0070f2)]/20">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#1d2d3e]">
                  {isEditing ? 'Editar lançamento' : 'Novo lançamento'}
                </h2>
                <p className="text-xs text-[#6a6d70]">Receita ou despesa — vínculo com BM / OS</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-[#f5f6f7] text-[#6a6d70] min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex gap-1 mt-3">
            {(['geral', 'vinculos'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFormTab(t)}
                className={`px-3 py-2 text-sm font-semibold rounded-lg min-h-[40px] ${
                  formTab === t
                    ? 'bg-[var(--sap-brand,#0070f2)] text-white'
                    : 'bg-[#f5f6f7] text-[#556b82]'
                }`}
              >
                {t === 'geral' ? 'Geral' : 'Vínculos (BM)'}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1">
          {formTab === 'geral' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleTypeChange('income')}
                  className={`flex-1 py-3 rounded-lg text-sm font-semibold min-h-[48px] ${
                    type === 'income'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white border border-[#d9dde1] text-[#32363a]'
                  }`}
                >
                  Receita
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeChange('expense')}
                  className={`flex-1 py-3 rounded-lg text-sm font-semibold min-h-[48px] ${
                    type === 'expense'
                      ? 'bg-red-600 text-white'
                      : 'bg-white border border-[#d9dde1] text-[#32363a]'
                  }`}
                >
                  Despesa
                </button>
              </div>

              <div className="space-y-1">
                <label className={labelCls}>Descrição</label>
                <input
                  className={fieldCls}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex.: Recebimento BM 012"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className={labelCls}>Valor (R$)</label>
                  <input
                    className={fieldCls}
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0,00"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Data</label>
                  <input
                    type="date"
                    className={fieldCls}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Categoria</label>
                  <select
                    className={fieldCls}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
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
                  <select
                    className={fieldCls}
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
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
                <label className={labelCls}>Boletim de Medição (BM)</label>
                <select
                  className={fieldCls}
                  value={relatedMeasurementBulletinId}
                  onChange={(e) => applyBulletin(e.target.value)}
                >
                  <option value="">— Selecione o BM —</option>
                  {measurementBulletins.map((b) => {
                    const label =
                      (b as any).bulletinNumber ||
                      (b as any).number ||
                      b.id;
                    const net = Number(b.netAmountToInvoice) || 0;
                    return (
                      <option key={b.id} value={b.id}>
                        {`BM ${label}${b.clientName ? ` — ${b.clientName}` : ''}${
                          net ? ` · R$ ${net.toFixed(2)}` : ''
                        }`}
                      </option>
                    );
                  })}
                </select>
                <p className="text-xs text-[#6a6d70]">
                  Ao escolher o BM, valor líquido, cliente e OS são preenchidos automaticamente.
                </p>
              </div>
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
                <input
                  className={fieldCls}
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Nome do cliente"
                />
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

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2 border-t border-[#d9dde1]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 text-sm font-semibold rounded-lg border border-[#d9dde1] bg-white text-[#32363a] min-h-[48px]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-3 text-sm font-semibold rounded-lg bg-[var(--sap-brand,#0070f2)] text-white disabled:opacity-60 min-h-[48px]"
            >
              {saving ? 'Gravando…' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
