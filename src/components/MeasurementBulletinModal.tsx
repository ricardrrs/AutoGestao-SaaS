import React, { useState } from 'react';
import { MeasurementBulletin, MeasurementBulletinItem, WorkOrder } from '../types';
import { storage } from '../services/storage';
import { formatCurrency } from '../utils/formatters';
import { X, Plus, Trash2, PenTool } from 'lucide-react';
import { SignaturePad } from './SignaturePad';

interface MeasurementBulletinModalProps {
  bulletin?: MeasurementBulletin | null;
  workOrders: WorkOrder[];
  /** OS pré-selecionada ao abrir via botão Faturar */
  initialWorkOrderId?: string;
  onClose: () => void;
  onSave: (bulletin: MeasurementBulletin) => void;
}

function mapWoLineToBmItem(
  it: any,
  idx: number,
  itemNumber: string,
  kind: 'service' | 'material',
): MeasurementBulletinItem {
  const launchesQty = (it.launchAssets || []).reduce(
    (s: number, la: any) => s + (Number(la.totalQuantity) || 0),
    0,
  );
  const contractQty =
    Number(it.totalQuantity) > 0
      ? Number(it.totalQuantity)
      : launchesQty > 0
        ? launchesQty
        : Number(it.quantity) || 0;
  const lineTotal = Number(it.total) || 0;
  const unitPrice =
    contractQty > 0 && lineTotal > 0
      ? lineTotal / contractQty
      : Number(it.unitPrice) || Number(it.unitCost) || 0;
  const half = contractQty * 0.5;
  const tag = [it.equipmentTag, it.equipmentName].filter(Boolean).join(' — ');
  const baseDesc =
    tag
      ? `${tag} · ${it.description || it.name || ''}`.trim()
      : it.description || it.name || (kind === 'material' ? 'Material / insumo' : 'Serviço');
  const description =
    kind === 'material' && !/^\s*\[?material/i.test(baseDesc)
      ? `Material · ${baseDesc}`
      : baseDesc;
  return {
    id: `bm_it_${Date.now()}_${kind}_${idx}`,
    itemNumber,
    description,
    unit: it.unit || 'un',
    unitPrice,
    contractQuantity: contractQty,
    previousAccumulatedQty: 0,
    currentPeriodQty: half,
    totalAccumulatedQty: half,
    balanceQty: Math.max(0, contractQty - half),
    progressPercent: contractQty > 0 ? 50.0 : 0,
    currentPeriodAmount: half * unitPrice,
    totalAccumulatedAmount: half * unitPrice,
  };
}

function buildItemsFromWorkOrder(wo?: WorkOrder | null): MeasurementBulletinItem[] {
  const services = Array.isArray(wo?.items) ? (wo!.items as any[]) : [];
  const materials = Array.isArray(wo?.materials) ? (wo!.materials as any[]) : [];

  if (!services.length && !materials.length) {
    return [
      {
        id: `bm_it_${Date.now()}`,
        itemNumber: '1.1',
        description: 'Serviço técnico de montagem e aplicação',
        unit: 'm²',
        unitPrice: 150.0,
        contractQuantity: 100,
        previousAccumulatedQty: 0,
        currentPeriodQty: 50,
        totalAccumulatedQty: 50,
        balanceQty: 50,
        progressPercent: 50.0,
        currentPeriodAmount: 7500.0,
        totalAccumulatedAmount: 7500.0,
      },
    ];
  }

  const result: MeasurementBulletinItem[] = [];
  services.forEach((it, idx) => {
    result.push(mapWoLineToBmItem(it, idx, `1.${idx + 1}`, 'service'));
  });
  materials.forEach((it, idx) => {
    result.push(mapWoLineToBmItem(it, idx, `2.${idx + 1}`, 'material'));
  });
  return result;
}

export const MeasurementBulletinModal: React.FC<MeasurementBulletinModalProps> = ({
  bulletin,
  workOrders,
  initialWorkOrderId,
  onClose,
  onSave,
}) => {
  const [formTab, setFormTab] = useState('geral');
  const isEditing = !!bulletin;
  const currentYear = new Date().getFullYear();

  const defaultBmId =
    bulletin?.id ||
    bulletin?.number ||
    `BM-${currentYear}-${String(storage.getMeasurementBulletins().length + 1).padStart(3, '0')}`;
  const [id, setId] = useState(defaultBmId);
  /** Nº BM (documento) editável */
  const [bmNumber, setBmNumber] = useState<string>(String(bulletin?.number || bulletin?.id || defaultBmId));
  /** Nº da medição (1ª, 2ª…) — controle de faturamento parcial */
  const nextSeqForWO = (() => {
    const woId = bulletin?.workOrderId || initialWorkOrderId;
    if (!woId) return 1;
    const existing = storage.getMeasurementBulletins().filter((b) => b.workOrderId === woId);
    if (bulletin?.measurementSequence) return Number(bulletin.measurementSequence) || 1;
    const maxSeq = existing.reduce((m, b) => Math.max(m, Number(b.measurementSequence) || 0), 0);
    return maxSeq + 1;
  })();
  const [measurementSequence, setMeasurementSequence] = useState<number>(
    Number(bulletin?.measurementSequence) || nextSeqForWO
  );
  const [workOrderId, setWorkOrderId] = useState(bulletin?.workOrderId || initialWorkOrderId || workOrders[0]?.id || '');
  const prefillWO = workOrders.find((w) => w.id === (bulletin?.workOrderId || initialWorkOrderId));

  const resolveMeasurementObject = (wo?: WorkOrder | null) => {
    if (!wo) return '';
    let proposalNo = '';
    if (wo.quoteId) {
      const q = storage.getQuotes().find((x) => x.id === wo.quoteId);
      proposalNo = (q?.number || q?.id || wo.quoteId || '').toString();
    }
    const oc = (wo.purchaseOrderNumber || '').toString().trim();
    const parts: string[] = [];
    if (proposalNo) parts.push(`Proposta ${proposalNo}`);
    if (oc) parts.push(`OC ${oc}`);
    if (!parts.length) {
      parts.push(`OS ${wo.number || wo.id}`);
    }
    return parts.join(' · ');
  };

  const [contractRef, setContractRef] = useState(
    bulletin?.contractRef || prefillWO?.contractNumber || ''
  );
  /** Objeto da medição = nº da Proposta + nº da Ordem de Compra */
  const [title, setTitle] = useState(
    bulletin?.title || resolveMeasurementObject(prefillWO) || 'Objeto da medição'
  );
  const [periodStart, setPeriodStart] = useState(
    bulletin?.periodStart || new Date(Date.now() - 15 * 86400000).toISOString().split('T')[0]
  );
  const [periodEnd, setPeriodEnd] = useState(
    bulletin?.periodEnd || new Date().toISOString().split('T')[0]
  );
  const [status, setStatus] = useState<'draft' | 'pending_approval' | 'approved' | 'invoiced'>(
    bulletin?.status || 'draft'
  );
  const [notes, setNotes] = useState(
    bulletin?.notes ||
      'Medição técnica apurada em conjunto com a fiscalização de campo. Serviços em conformidade com as normas técnicas.'
  );

  const [retentionPercent, setRetentionPercent] = useState<number>(bulletin?.retentionPercent ?? 5.0);
  const [taxRetentionPercent, setTaxRetentionPercent] = useState<number>(bulletin?.taxRetentionPercent ?? 5.0);

  const selectedWO = workOrders.find((w) => w.id === workOrderId);

  const [items, setItems] = useState<MeasurementBulletinItem[]>(() =>
    bulletin?.items?.length
      ? bulletin.items
      : buildItemsFromWorkOrder(
          workOrders.find((w) => w.id === (bulletin?.workOrderId || initialWorkOrderId || workOrders[0]?.id))
        )
  );

  // Ao trocar a OS, recarrega itens a partir dos dados da OS (novo BM)
  const handleWorkOrderChange = (woId: string) => {
    setWorkOrderId(woId);
    if (isEditing) return;
    const wo = workOrders.find((w) => w.id === woId);
    setItems(buildItemsFromWorkOrder(wo));
    if (wo) {
      setContractRef(wo.contractNumber || '');
      setTitle(resolveMeasurementObject(wo));
      const existing = storage.getMeasurementBulletins().filter((b) => b.workOrderId === woId);
      const maxSeq = existing.reduce((m, b) => Math.max(m, Number(b.measurementSequence) || 0), 0);
      setMeasurementSequence(maxSeq + 1);
    }
  };

  const [fiscalInspectorName, setFiscalInspectorName] = useState(
    bulletin?.fiscalInspectorName || 'Eng. Marcelo Alcantara (Fiscal do Contrato)'
  );
  const [fiscalInspectorRole, setFiscalInspectorRole] = useState(bulletin?.fiscalInspectorRole || 'Fiscal de Contrato');
  const [requesterId, setRequesterId] = useState(bulletin?.requesterId || '');
  const [fiscalApprovalSignature, setFiscalApprovalSignature] = useState(
    bulletin?.fiscalApprovalSignature || ''
  );
  const [contractorSignature, setContractorSignature] = useState(
    bulletin?.contractorSignature || ''
  );
  const [signatureMode, setSignatureMode] = useState<'contractor' | 'fiscal' | null>(null);

  // Totals
  const subtotalCurrentPeriod = items.reduce((acc, i) => acc + (Number(i.currentPeriodAmount) || 0), 0);
  const retentionAmount = subtotalCurrentPeriod * (retentionPercent / 100);
  const taxRetentionAmount = subtotalCurrentPeriod * (taxRetentionPercent / 100);
  const netAmountToInvoice = Math.max(0, subtotalCurrentPeriod - retentionAmount - taxRetentionAmount);

  const handleAddItem = () => {
    const newItem: MeasurementBulletinItem = {
      id: `bm_it_${Date.now()}`,
      itemNumber: `1.${items.length + 1}`,
      description: 'Novo item de serviço medido',
      unit: 'm²',
      unitPrice: 100.0,
      contractQuantity: 50,
      previousAccumulatedQty: 0,
      currentPeriodQty: 25,
      totalAccumulatedQty: 25,
      balanceQty: 25,
      progressPercent: 50.0,
      currentPeriodAmount: 2500.0,
      totalAccumulatedAmount: 2500.0,
    };
    setItems([...items, newItem]);
  };

  const updateItem = (index: number, field: keyof MeasurementBulletinItem, val: any) => {
    const list = [...items];
    const item = { ...list[index], [field]: val };

    const contractQ = field === 'contractQuantity' ? Number(val) || 0 : item.contractQuantity;
    const prevQ = field === 'previousAccumulatedQty' ? Number(val) || 0 : item.previousAccumulatedQty;
    const currQ = field === 'currentPeriodQty' ? Number(val) || 0 : item.currentPeriodQty;
    const price = field === 'unitPrice' ? Number(val) || 0 : item.unitPrice;

    item.totalAccumulatedQty = prevQ + currQ;
    item.balanceQty = Math.max(0, contractQ - item.totalAccumulatedQty);
    item.progressPercent = contractQ > 0 ? (item.totalAccumulatedQty / contractQ) * 100 : 0;
    item.currentPeriodAmount = currQ * price;
    item.totalAccumulatedAmount = item.totalAccumulatedQty * price;

    list[index] = item;
    setItems(list);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const wo = workOrders.find((w) => w.id === workOrderId);

    const saved: MeasurementBulletin = {
      id: (bmNumber || id).trim() || id,
      number: (bmNumber || id).trim() || id,
      bulletinNumber: measurementSequence,
      measurementSequence: Number(measurementSequence) || 1,
      workOrderId,
      workOrderNumber: (() => {
        // Preferir número legível da OS; nunca gravar id interno (os_xxx) como "número"
        const n = (wo?.number || '').trim();
        if (n && !/^os[_-]/i.test(n) && n !== (wo?.id || '')) return n;
        if (n && n !== (wo?.id || '') && !/^os_[a-z0-9]+(_[a-z0-9]+)+$/i.test(n)) return n;
        return undefined as any;
      })(),
      workOrderTitle: wo?.title || 'Execução de Serviços Industriais',
      clientId: wo?.clientId || '',
      clientName: wo?.clientName || 'Cliente',
      contractRef,
      periodStart,
      periodEnd,
      title,
      items,
      subtotalCurrentPeriod,
      retentionPercent: Number(retentionPercent) || 0,
      retentionAmount,
      taxRetentionPercent: Number(taxRetentionPercent) || 0,
      taxRetentionAmount,
      netAmountToInvoice,
      status,
      notes,
      fiscalInspectorName,
      fiscalInspectorRole,
      requesterId: requesterId || undefined,
      fiscalApprovalSignature: fiscalApprovalSignature || undefined,
      contractorSignature: contractorSignature || undefined,
      createdAt: bulletin?.createdAt || new Date().toISOString(),
    };

    onSave(saved);
  };

  return (
    <>
      <div className="sap-object-page w-full min-h-[calc(100vh-2.75rem)] bg-[#f5f6f7] flex flex-col flex flex-col">
        <div className="w-full flex flex-col flex-1 min-h-0">
          {/* Header */}
                <div className="bg-white border-b border-[#d9dde1] px-4 sm:px-6 py-2 shrink-0 sticky top-0 z-30">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-[#6a6d70] font-mono">{id} · {isEditing ? 'Alterar' : 'Incluir'}</p>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1d2d3e] tracking-tight">
              {isEditing ? 'Alterar Boletim de Medição' : 'Novo Boletim de Medição (BM)'}
            </h1>
            
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={onClose} className="text-sm font-semibold text-[#0064d9] hover:underline px-2 py-1">
              Voltar
            </button>
          </div>
        </div>
      </div>
<div className="sap-form-tabs bg-white border-b border-[#d9dde1] px-4 sm:px-6 flex gap-1 overflow-x-auto shrink-0 sticky top-[3.25rem] z-29">
        {([['geral', 'Dados gerais'],
          ['medicao', 'Medição']] as const).map(([tid, tlab]) => (
          <button
            key={tid}
            type="button"
            onClick={() => setFormTab(tid)}
            className={`px-3 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
              formTab === tid ? 'border-[#0070f2] text-[#0070f2]' : 'border-transparent text-[#6a6d70]'
            }`}
          >
            {tlab}
          </button>
        ))}
      </div>
<form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto p-2 sm:p-3 space-y-3">
          {formTab === 'geral' && (
            <div className="space-y-4">
            {/* Parameters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Nº BM *</label>
                <input
                  type="text"
                  required
                  value={bmNumber}
                  onChange={(e) => {
                    const v = e.target.value;
                    setBmNumber(v);
                    if (!isEditing) setId(v);
                  }}
                  placeholder="Ex: BM-2026-001"
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs font-mono text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Nº da medição *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={measurementSequence}
                  onChange={(e) => setMeasurementSequence(parseInt(e.target.value, 10) || 1)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs font-mono text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
                <p className="text-[10px] text-neutral-500">Sequência do faturamento parcial (1ª, 2ª, 3ª…).</p>
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-medium text-neutral-300">Objeto da medição *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Proposta … · OC …"
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
                <p className="text-[10px] text-neutral-500">Preenchido com nº da Proposta e nº da Ordem de Compra (editável).</p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Ordem de Serviço (OS) *</label>
                <select
                  value={workOrderId}
                  onChange={(e) => handleWorkOrderChange(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                >
                  {workOrders.map((w) => (
                    <option key={w.id} value={w.id}>
                      {(w.number && !String(w.number).startsWith('os_') ? w.number : w.id)} — {w.clientName || 'Cliente'}{w.title ? ` (${w.title})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Ref. Contrato / Pedido</label>
                <input
                  type="text"
                  value={contractRef}
                  onChange={(e) => setContractRef(e.target.value)}
                  placeholder="Ex: CT-094/2026"
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs font-mono text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Início do Período Medido</label>
                <input
                  type="date"
                  value={periodStart}
                  onChange={(e) => setPeriodStart(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs font-mono text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Fim do Período Medido</label>
                <input
                  type="date"
                  value={periodEnd}
                  onChange={(e) => setPeriodEnd(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs font-mono text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Status da Medição</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value="draft">Rascunho de Medição</option>
                  <option value="pending_approval">Aguardando Validação Fiscal</option>
                  <option value="approved">Aprovado pela Fiscalização</option>
                  <option value="invoiced">Faturado / NF Liberada</option>
                </select>
              </div>
            </div>
            </div>
          )}
          {formTab === 'medicao' && (
            <div className="space-y-4">

            {/* Measurement Items Table */}
            <div className="space-y-3 border-t border-neutral-800 pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-200">
                    Planilha de Medição de Avanço Físico-Financeiro
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Controle de quantidade contratada, medição acumulada anterior, medição do período e saldo
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="flex items-center gap-1 rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:bg-neutral-700 hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Item de Medição
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-800/60 text-neutral-400 border-b border-neutral-700">
                    <tr>
                      <th className="py-2.5 px-2 w-12 text-center">Item</th>
                      <th className="py-2.5 px-3">Descrição do Serviço Contratado</th>
                      <th className="py-2.5 px-2 w-16 text-center">Unid</th>
                      <th className="py-2.5 px-2 w-20 text-right">Preço Unit.</th>
                      <th className="py-2.5 px-2 w-20 text-center">Qtd Contrat.</th>
                      <th className="py-2.5 px-2 w-20 text-center">Acum. Ant.</th>
                      <th className="py-2.5 px-2 w-20 text-center">Medição Per.</th>
                      <th className="py-2.5 px-2 w-20 text-center">Acum. Atual</th>
                      <th className="py-2.5 px-2 w-16 text-center">% Avanço</th>
                      <th className="py-2.5 px-3 w-28 text-right">Valor Período</th>
                      <th className="py-2.5 px-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/60">
                    {items.map((it, idx) => (
                      <tr key={it.id || idx} className="hover:bg-neutral-800/40">
                        <td className="py-2 px-2 text-center font-mono text-neutral-400">
                          <input
                            type="text"
                            value={it.itemNumber}
                            onChange={(e) => updateItem(idx, 'itemNumber', e.target.value)}
                            className="w-10 bg-transparent text-center font-mono text-xs text-neutral-300 focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={it.description}
                            onChange={(e) => updateItem(idx, 'description', e.target.value)}
                            className="w-full bg-transparent font-medium text-neutral-200 border-b border-neutral-700 focus:outline-none focus:border-amber-500"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="text"
                            value={it.unit}
                            onChange={(e) => updateItem(idx, 'unit', e.target.value)}
                            className="w-12 bg-neutral-800 border border-neutral-700 rounded text-center text-xs text-neutral-300 py-1"
                          />
                        </td>
                        <td className="py-2 px-2 text-right">
                          <input
                            type="number"
                            step="0.01"
                            value={it.unitPrice}
                            onChange={(e) => updateItem(idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                            className="w-20 bg-neutral-800 border border-neutral-700 rounded text-right font-mono py-1 px-1.5 text-xs text-neutral-200"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="number"
                            step="any"
                            value={it.contractQuantity}
                            onChange={(e) => updateItem(idx, 'contractQuantity', parseFloat(e.target.value) || 0)}
                            className="w-16 bg-neutral-800 border border-neutral-700 rounded text-center font-mono py-1 text-xs text-neutral-200"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="number"
                            step="any"
                            value={it.previousAccumulatedQty}
                            onChange={(e) => updateItem(idx, 'previousAccumulatedQty', parseFloat(e.target.value) || 0)}
                            className="w-16 bg-neutral-800 border border-neutral-700 rounded text-center font-mono py-1 text-xs text-neutral-400"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="number"
                            step="any"
                            value={it.currentPeriodQty}
                            onChange={(e) => updateItem(idx, 'currentPeriodQty', parseFloat(e.target.value) || 0)}
                            className="w-16 bg-neutral-800 border border-neutral-700 rounded text-center font-mono font-bold py-1 text-xs text-amber-400 focus:border-amber-400"
                          />
                        </td>
                        <td className="py-2 px-2 text-center font-mono font-semibold text-neutral-200">
                          {it.totalAccumulatedQty}
                        </td>
                        <td className="py-2 px-2 text-center font-mono text-emerald-400 font-medium">
                          {it.progressPercent.toFixed(1)}%
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-amber-400 tabular-nums">
                          {formatCurrency(it.currentPeriodAmount)}
                        </td>
                        <td className="py-2 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="p-1 text-neutral-500 hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Retentions and Invoicing Box */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-neutral-800 pt-5">
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-neutral-200">Retenções e Condições Fiscais</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-neutral-400">Retenção Técnica Contratual (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={retentionPercent}
                      onChange={(e) => setRetentionPercent(parseFloat(e.target.value) || 0)}
                      className="w-full bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-xs font-mono text-neutral-200"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-neutral-400">Retenção Tributária / ISS (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={taxRetentionPercent}
                      onChange={(e) => setTaxRetentionPercent(parseFloat(e.target.value) || 0)}
                      className="w-full bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-xs font-mono text-neutral-200"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-neutral-400">Observações Técnicas do Boletim</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full bg-neutral-800 border border-neutral-700 rounded p-2 text-xs text-neutral-200"
                  />
                </div>
              </div>

              {/* Invoicing Summary */}
              <div className="rounded-xl border border-neutral-800 bg-neutral-800/40 p-4 space-y-2 text-xs">
                <div className="flex justify-between text-neutral-300">
                  <span>Subtotal Medido no Período:</span>
                  <span className="font-mono font-bold">{formatCurrency(subtotalCurrentPeriod)}</span>
                </div>
                {retentionAmount > 0 && (
                  <div className="flex justify-between text-neutral-400">
                    <span>(-) Retenção Técnica ({retentionPercent}%):</span>
                    <span className="font-mono text-red-400">-{formatCurrency(retentionAmount)}</span>
                  </div>
                )}
                {taxRetentionAmount > 0 && (
                  <div className="flex justify-between text-neutral-400">
                    <span>(-) Retenção de Tributos / ISS ({taxRetentionPercent}%):</span>
                    <span className="font-mono text-red-400">-{formatCurrency(taxRetentionAmount)}</span>
                  </div>
                )}
                <div className="border-t border-neutral-700 pt-2 flex justify-between items-baseline font-bold text-sm">
                  <span className="text-neutral-100">Valor Líquido Liberado para NF-e:</span>
                  <span className="font-mono text-emerald-400 text-base">{formatCurrency(netAmountToInvoice)}</span>
                </div>
              </div>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-neutral-800 pt-5">
              <div className="p-3 rounded-lg border border-neutral-800 bg-neutral-800/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-200">
                    Responsável da Contratada (Sua Empresa)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSignatureMode('contractor')}
                    className="text-[11px] text-amber-400 hover:underline flex items-center gap-1"
                  >
                    <PenTool className="h-3 w-3" />
                    {contractorSignature ? 'Refazer' : 'Assinar'}
                  </button>
                </div>
                {contractorSignature ? (
                  <div className="bg-white p-1 rounded">
                    <img src={contractorSignature} alt="Assinatura Contratada" className="h-10 object-contain mx-auto" />
                  </div>
                ) : (
                  <p className="text-[10px] text-neutral-500 italic">Assinatura pendente</p>
                )}
              </div>

              <div className="p-3 rounded-lg border border-neutral-800 bg-neutral-800/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-200">
                    Solicitante / Fiscal do Cliente
                  </span>
                  <button
                    type="button"
                    onClick={() => setSignatureMode('fiscal')}
                    className="text-[11px] text-amber-400 hover:underline flex items-center gap-1"
                  >
                    <PenTool className="h-3 w-3" />
                    {fiscalApprovalSignature ? 'Refazer' : 'Assinar'}
                  </button>
                </div>
                {(() => {
                  const wo = workOrders.find((w) => w.id === workOrderId);
                  const cl = storage.getClients().find((c) => c.id === wo?.clientId);
                  if (cl?.requesters && cl.requesters.length > 0) {
                    return (
                      <select
                        value={requesterId}
                        onChange={(e) => {
                          const rId = e.target.value;
                          setRequesterId(rId);
                          const r = cl.requesters?.find((item) => item.id === rId);
                          if (r) {
                            setFiscalInspectorName(r.name);
                            setFiscalInspectorRole(r.role);
                          }
                        }}
                        className="w-full rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-200 cursor-pointer"
                      >
                        <option value="">Selecionar Solicitante Cadastrado...</option>
                        {cl.requesters.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} — {r.role} {r.department ? `(${r.department})` : ''}
                          </option>
                        ))}
                      </select>
                    );
                  }
                  return null;
                })()}
                <input
                  type="text"
                  value={fiscalInspectorName}
                  onChange={(e) => setFiscalInspectorName(e.target.value)}
                  placeholder="Nome do fiscal ou supervisor do cliente"
                  className="w-full rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-200"
                />
                {fiscalApprovalSignature ? (
                  <div className="bg-white p-1 rounded">
                    <img src={fiscalApprovalSignature} alt="Assinatura Fiscal" className="h-10 object-contain mx-auto" />
                  </div>
                ) : (
                  <p className="text-[10px] text-neutral-500 italic">Assinatura pendente</p>
                )}
              </div>
            </div>

            </div>
          )}

            {/* Actions — sempre visível */}
            </div>
          <div className="sap-form-footer">
              <button type="button" onClick={onClose} className="sap-btn-cancel">Cancelar</button>
              <button type="submit" className="sap-btn-save">Salvar</button>
            </div>
          </form>
        </div>
      </div>

      {signatureMode && (
        <SignaturePad
          title={
            signatureMode === 'contractor'
              ? 'Assinatura do Responsável da Contratada'
              : 'Assinatura da Fiscalização / Validação de Medição'
          }
          subtitle="Desenhe a assinatura com o dedo ou mouse no campo abaixo"
          onSave={(dataUrl) => {
            if (signatureMode === 'contractor') setContractorSignature(dataUrl);
            else setFiscalApprovalSignature(dataUrl);
            setSignatureMode(null);
          }}
          onCancel={() => setSignatureMode(null)}
        />
      )}
    </>
  );
};
