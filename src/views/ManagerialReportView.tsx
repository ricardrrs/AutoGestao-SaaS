import React, { useMemo, useState } from 'react';
import { Client, Contract, Quote } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  Search,
  Printer,
  Filter,
  FileBarChart2,
  Calendar,
  Building2,
  User,
  X,
} from 'lucide-react';

interface ManagerialReportViewProps {
  quotes: Quote[];
  workOrders?: any[];
  dailyReports?: any[];
  timeSheets?: any[];
  measurementBulletins?: any[];
  clients: Client[];
  contracts?: Contract[];
  companyName?: string;
  onPrint: (rows: ManagerialRow[], filters: ManagerialFilters) => void;
}

export interface ManagerialFilters {
  dateFrom: string;
  dateTo: string;
  clientId: string;
  clientName?: string;
  contractNumber: string;
  requester: string;
  executionStatus: string;
  paymentStatus: string;
  search: string;
}

export interface ManagerialRow {
  id: string;
  source: 'quote';
  number: string;
  date: string;
  clientName: string;
  contractNumber?: string;
  title: string;
  requesterName?: string;
  /** Status operacional derivado: draft/sent/approved/in_progress/invoiced/... */
  pipelineStatus: string;
  executionStatus: string;
  paymentStatus: string;
  amount: number;
  purchaseOrderNumber?: string;
  linkedOs?: string;
  hasRdo?: boolean;
  hasDht?: boolean;
  hasBm?: boolean;
  /** Avanço físico % */
  physicalProgress?: number;
}

const PIPELINE_LABEL: Record<string, string> = {
  draft: 'Rascunho',
  sent: 'Enviada',
  approved: 'Aprovado (OS gerada)',
  in_progress: 'Em andamento (RDO/DHT)',
  invoiced: 'Faturado (BM)',
  converted: 'Aprovado (OS gerada)',
  rejected: 'Rejeitada',
  expired: 'Expirada',
};

const PAY_LABEL: Record<string, string> = {
  unpaid: 'Não faturado',
  partial: 'Parcial',
  paid: 'Pago',
  invoiced: 'Faturado',
};


function computePhysicalProgress(
  q: Quote,
  workOrders: any[],
  bulletins: any[],
): number {
  const relatedWO = (workOrders || []).filter(
    (w) => w.quoteId === q.id || w.id === q.convertedWorkOrderId,
  );
  const woIds = new Set(relatedWO.map((w) => w.id));
  if (q.convertedWorkOrderId) woIds.add(q.convertedWorkOrderId);
  const bms = (bulletins || []).filter((b) => b.workOrderId && woIds.has(b.workOrderId));
  if (!bms.length) return 0;
  let totalContract = 0;
  let totalAccum = 0;
  bms.forEach((bm) => {
    (bm.items || []).forEach((it: any) => {
      totalContract += Number(it.contractQuantity) || 0;
      totalAccum += Number(it.totalAccumulatedQty) || 0;
    });
  });
  if (totalContract > 0) {
    return Math.min(100, Math.round((totalAccum / totalContract) * 1000) / 10);
  }
  // fallback: média dos progressPercent dos itens
  let sumP = 0;
  let n = 0;
  bms.forEach((bm) => {
    (bm.items || []).forEach((it: any) => {
      if (it.progressPercent != null) {
        sumP += Number(it.progressPercent) || 0;
        n += 1;
      }
    });
  });
  if (n > 0) return Math.min(100, Math.round((sumP / n) * 10) / 10);
  return 0;
}

function derivePipeline(
  q: Quote,
  workOrders: any[],
  dailyReports: any[],
  timeSheets: any[],
  bulletins: any[],
): { status: string; linkedOs?: string; hasRdo: boolean; hasDht: boolean; hasBm: boolean } {
  if (q.status === 'rejected' || q.status === 'expired') {
    return { status: q.status, hasRdo: false, hasDht: false, hasBm: false };
  }

  const relatedWO = (workOrders || []).filter(
    (w) => w.quoteId === q.id || w.id === q.convertedWorkOrderId,
  );
  const woIds = new Set(relatedWO.map((w) => w.id));
  if (q.convertedWorkOrderId) woIds.add(q.convertedWorkOrderId);

  const hasBm = (bulletins || []).some(
    (b) => (b.workOrderId && woIds.has(b.workOrderId)) || b.quoteId === q.id,
  );
  const hasRdo = (dailyReports || []).some((r) => r.workOrderId && woIds.has(r.workOrderId));
  const hasDht = (timeSheets || []).some((t) => t.workOrderId && woIds.has(t.workOrderId));
  const hasOS = relatedWO.length > 0 || !!q.convertedWorkOrderId;
  const linkedOs = relatedWO[0]?.id || q.convertedWorkOrderId;

  // Hierarquia: BM > RDO/DHT > OS > status do orçamento
  if (hasBm || q.status === 'invoiced') return { status: 'invoiced', linkedOs, hasRdo, hasDht, hasBm: true };
  if (hasRdo || hasDht || q.status === 'in_progress')
    return { status: 'in_progress', linkedOs, hasRdo, hasDht, hasBm };
  if (hasOS || q.status === 'approved' || q.status === 'converted')
    return { status: 'approved', linkedOs, hasRdo, hasDht, hasBm };
  return { status: q.status || 'draft', linkedOs, hasRdo, hasDht, hasBm };
}

function paymentFromPipeline(pipeline: string): string {
  if (pipeline === 'invoiced') return 'invoiced';
  return 'unpaid';
}

export const ManagerialReportView: React.FC<ManagerialReportViewProps> = ({
  quotes,
  workOrders = [],
  dailyReports = [],
  timeSheets = [],
  measurementBulletins = [],
  clients,
  contracts = [],
  onPrint,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const yearStart = `${new Date().getFullYear()}-01-01`;

  const [dateFrom, setDateFrom] = useState(yearStart);
  const [dateTo, setDateTo] = useState(today);
  const [clientId, setClientId] = useState('all');
  const [contractNumber, setContractNumber] = useState('all');
  const [requester, setRequester] = useState('all');
  const [executionStatus, setExecutionStatus] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [search, setSearch] = useState('');

  const allRows: ManagerialRow[] = useMemo(() => {
    return (quotes || []).map((q) => {
      const d = derivePipeline(q, workOrders, dailyReports, timeSheets, measurementBulletins);
      const date = (q.issueDate || q.createdAt || '').toString().slice(0, 10);
      return {
        id: q.id,
        source: 'quote' as const,
        number: q.number || q.id,
        date,
        clientName: q.clientName || '—',
        contractNumber: q.contractNumber,
        title: q.title || '',
        requesterName: q.requesterName,
        pipelineStatus: d.status,
        executionStatus: d.status,
        paymentStatus: paymentFromPipeline(d.status),
        amount: Number(q.totalAmount ?? q.total) || 0,
        purchaseOrderNumber: q.purchaseOrderNumber || '',
        linkedOs: d.linkedOs,
        hasRdo: d.hasRdo,
        hasDht: d.hasDht,
        hasBm: d.hasBm,
        physicalProgress: computePhysicalProgress(q, workOrders, measurementBulletins),
      };
    });
  }, [quotes, workOrders, dailyReports, timeSheets, measurementBulletins]);

  const requesterOptions = useMemo(() => {
    const set = new Set<string>();
    allRows.forEach((r) => {
      if (r.requesterName?.trim()) set.add(r.requesterName.trim());
    });
    return Array.from(set).sort();
  }, [allRows]);

  const contractOptions = useMemo(() => {
    const set = new Set<string>();
    (contracts || []).forEach((c) => {
      if (c.number?.trim()) set.add(c.number.trim());
    });
    allRows.forEach((r) => {
      if (r.contractNumber?.trim()) set.add(r.contractNumber.trim());
    });
    return Array.from(set).sort();
  }, [contracts, allRows]);

  const filters: ManagerialFilters = {
    dateFrom,
    dateTo,
    clientId,
    clientName: clientId !== 'all' ? clients.find((c) => c.id === clientId)?.name : undefined,
    contractNumber,
    requester,
    executionStatus,
    paymentStatus,
    search,
  };

  const filtered = useMemo(() => {
    return allRows.filter((r) => {
      if (dateFrom && r.date && r.date < dateFrom) return false;
      if (dateTo && r.date && r.date > dateTo) return false;
      if (clientId !== 'all') {
        const client = clients.find((x) => x.id === clientId);
        const q = quotes.find((x) => x.id === r.id);
        const matchId = q && q.clientId === clientId;
        const matchName = client && r.clientName === client.name;
        if (!matchId && !matchName) return false;
      }
      if (contractNumber !== 'all' && (r.contractNumber || '').trim() !== contractNumber) return false;
      if (requester !== 'all' && (r.requesterName || '').trim() !== requester) return false;
      if (executionStatus !== 'all' && r.pipelineStatus !== executionStatus) return false;
      if (paymentStatus !== 'all' && r.paymentStatus !== paymentStatus) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = [r.number, r.clientName, r.title, r.contractNumber, r.requesterName, r.linkedOs]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    allRows,
    dateFrom,
    dateTo,
    clientId,
    contractNumber,
    requester,
    executionStatus,
    paymentStatus,
    search,
    clients,
    quotes,
  ]);

  const totalAmount = filtered.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const selectedClientName =
    clientId !== 'all' ? clients.find((c) => c.id === clientId)?.name || clientId : null;
  const hideClientColumn = clientId !== 'all';
  const hideContractColumn = contractNumber !== 'all';
  const hideRequesterColumn = requester !== 'all';
  const hideStatusColumn = executionStatus !== 'all';
  const hidePaymentColumn = paymentStatus !== 'all';
  const visibleColCount =
    1 + // número
    (hideClientColumn ? 0 : 1) +
    (hideContractColumn ? 0 : 1) +
    (hideRequesterColumn ? 0 : 1) +
    (hideStatusColumn ? 0 : 1) +
    1 + // avanço
    1 + // OC
    (hidePaymentColumn ? 0 : 1) +
    1; // valor

  const clearFilters = () => {
    setDateFrom(yearStart);
    setDateTo(today);
    setClientId('all');
    setContractNumber('all');
    setRequester('all');
    setExecutionStatus('all');
    setPaymentStatus('all');
    setSearch('');
  };

  const countBy = (status: string) => filtered.filter((r) => r.pipelineStatus === status).length;

  return (
    <div className="space-y-2">
      <div className="page-toolbar space-y-1">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-100 flex items-center gap-2">
            <FileBarChart2 className="h-5 w-5 text-[#0070f2]" />
            Relatório Gerencial — Orçamentos / Propostas
          </h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Status derivado da operação: OS → Aprovado · RDO/DHT → Em andamento · BM → Faturado
          </p>
        </div>
        <button
          type="button"
          onClick={() => onPrint(filtered.map((r) => ({ ...r })), { ...filters, clientName: selectedClientName || filters.clientName })}
          className="flex items-center gap-1.5 rounded-lg bg-[#0070f2] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0060d1] shadow-sm shrink-0"
        >
          <Printer className="h-4 w-4" />
          Imprimir / Salvar PDF
        </button>
      </div>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-300">
            <Filter className="h-3.5 w-3.5" />
            Filtros
          </div>
          <button
            type="button"
            onClick={clearFilters}
            className="text-[11px] text-neutral-500 hover:text-neutral-200 flex items-center gap-1"
          >
            <X className="h-3 w-3" /> Limpar
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-0.5">
            <label className="text-[10px] uppercase text-neutral-500 flex items-center gap-1">
              <Calendar className="h-3 w-3" /> Data de
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-2.5 py-1.5 text-xs text-neutral-100"
            />
          </div>
          <div className="space-y-0.5">
            <label className="text-[10px] uppercase text-neutral-500">Data até</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-2.5 py-1.5 text-xs text-neutral-100"
            />
          </div>
          <div className="space-y-0.5">
            <label className="text-[10px] uppercase text-neutral-500 flex items-center gap-1">
              <Building2 className="h-3 w-3" /> Cliente
            </label>
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-2.5 py-1.5 text-xs text-neutral-100"
            >
              <option value="all">Todos</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-0.5">
            <label className="text-[10px] uppercase text-neutral-500">Contrato</label>
            <select
              value={contractNumber}
              onChange={(e) => setContractNumber(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-2.5 py-1.5 text-xs text-neutral-100"
            >
              <option value="all">Todos</option>
              {contractOptions.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-0.5">
            <label className="text-[10px] uppercase text-neutral-500 flex items-center gap-1">
              <User className="h-3 w-3" /> Solicitante
            </label>
            <select
              value={requester}
              onChange={(e) => setRequester(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-2.5 py-1.5 text-xs text-neutral-100"
            >
              <option value="all">Todos</option>
              {requesterOptions.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-0.5">
            <label className="text-[10px] uppercase text-neutral-500">Status (pipeline)</label>
            <select
              value={executionStatus}
              onChange={(e) => setExecutionStatus(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-2.5 py-1.5 text-xs text-neutral-100"
            >
              <option value="all">Todos</option>
              <option value="draft">Rascunho</option>
              <option value="sent">Enviada</option>
              <option value="approved">Aprovado (OS)</option>
              <option value="in_progress">Em andamento (RDO/DHT)</option>
              <option value="invoiced">Faturado (BM)</option>
              <option value="rejected">Rejeitada</option>
              <option value="expired">Expirada</option>
            </select>
          </div>
          <div className="space-y-0.5">
            <label className="text-[10px] uppercase text-neutral-500">Status pagamento</label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-2.5 py-1.5 text-xs text-neutral-100"
            >
              <option value="all">Todos</option>
              <option value="unpaid">Não faturado</option>
              <option value="invoiced">Faturado</option>
            </select>
          </div>
          <div className="space-y-0.5">
            <label className="text-[10px] uppercase text-neutral-500 flex items-center gap-1">
              <Search className="h-3 w-3" /> Busca
            </label>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nº, título, OS..."
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-2.5 py-1.5 text-xs text-neutral-100 placeholder-neutral-500"
            />
          </div>
        </div>
      </div>
      </div>

      {(selectedClientName || hideContractColumn || hideRequesterColumn || hideStatusColumn || hidePaymentColumn) && (
        <div className="rounded-lg border border-[#0070f2]/40 bg-[#0070f2]/10 px-3 py-2 text-xs text-[#a0cfff] flex flex-wrap gap-x-4 gap-y-1">
          <span className="font-semibold text-[#d0e8ff]">Filtros ativos:</span>
          {selectedClientName && <span>Cliente: {selectedClientName}</span>}
          {hideContractColumn && <span>Contrato: {contractNumber}</span>}
          {hideRequesterColumn && <span>Solicitante: {requester}</span>}
          {hideStatusColumn && <span>Status: {PIPELINE_LABEL[executionStatus] || executionStatus}</span>}
          {hidePaymentColumn && <span>Pagamento: {PAY_LABEL[paymentStatus] || paymentStatus}</span>}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3">
          <p className="text-[10px] uppercase text-neutral-500">Propostas</p>
          <p className="text-lg font-bold text-neutral-100 tabular-nums">{filtered.length}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3">
          <p className="text-[10px] uppercase text-neutral-500">Aprovadas (OS)</p>
          <p className="text-lg font-bold text-amber-400 tabular-nums">{countBy('approved')}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3">
          <p className="text-[10px] uppercase text-neutral-500">Em andamento</p>
          <p className="text-lg font-bold text-sky-400 tabular-nums">{countBy('in_progress')}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3">
          <p className="text-[10px] uppercase text-neutral-500">Faturadas</p>
          <p className="text-lg font-bold text-emerald-400 tabular-nums">{countBy('invoiced')}</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3 col-span-2">
          <p className="text-[10px] uppercase text-neutral-500">Valor total</p>
          <p className="text-lg font-bold text-emerald-400 tabular-nums">{formatCurrency(totalAmount)}</p>
        </div>
      </div>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-950/80 text-neutral-500 border-b border-neutral-800">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Número</th>
                {!hideClientColumn && <th className="py-2.5 px-3 font-semibold">Cliente</th>}
                {!hideContractColumn && <th className="py-2.5 px-3 font-semibold">Contrato</th>}
                {!hideRequesterColumn && <th className="py-2.5 px-3 font-semibold">Solicitante</th>}
                {!hideStatusColumn && <th className="py-2.5 px-3 font-semibold">Status</th>}
                <th className="py-2.5 px-3 font-semibold text-center">Avanço físico %</th>
                <th className="py-2.5 px-3 font-semibold">Nº OC</th>
                {!hidePaymentColumn && <th className="py-2.5 px-3 font-semibold">Pagamento</th>}
                <th className="py-2.5 px-3 font-semibold text-right">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={visibleColCount} className="py-10 text-center text-neutral-500">
                    Nenhum orçamento/proposta com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-neutral-800/40">
                    <td className="py-2 px-3 font-mono text-neutral-200">{r.number}</td>
                    {!hideClientColumn && (
                      <td className="py-2 px-3 text-neutral-200">{r.clientName}</td>
                    )}
                    {!hideContractColumn && (
                      <td className="py-2 px-3 font-mono text-neutral-400">{r.contractNumber || '—'}</td>
                    )}
                    {!hideRequesterColumn && (
                      <td className="py-2 px-3 text-neutral-400">{r.requesterName || '—'}</td>
                    )}
                    {!hideStatusColumn && (
                      <td className="py-2 px-3 text-neutral-200">
                        {PIPELINE_LABEL[r.pipelineStatus] || r.pipelineStatus}
                      </td>
                    )}
                    <td className="py-2 px-3 text-center font-mono font-semibold text-sky-300">
                      {(Number(r.physicalProgress) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%
                    </td>
                    <td className="py-2 px-3 font-mono text-neutral-300 text-xs">
                      {r.purchaseOrderNumber || '—'}
                    </td>
                    {!hidePaymentColumn && (
                      <td className="py-2 px-3 text-neutral-300">
                        {PAY_LABEL[r.paymentStatus] || r.paymentStatus}
                      </td>
                    )}
                    <td className="py-2 px-3 text-right font-mono font-semibold text-neutral-100">
                      {formatCurrency(r.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {filtered.length > 0 && (
              <tfoot>
                <tr className="border-t border-neutral-700 bg-neutral-950/50">
                  <td colSpan={Math.max(1, visibleColCount - 1)} className="py-2.5 px-3 text-right text-xs font-semibold text-neutral-400">
                    Total
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-400">
                    {formatCurrency(totalAmount)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};
