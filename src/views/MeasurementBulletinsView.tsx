import React, { useState } from 'react';
import { MeasurementBulletin, WorkOrder } from '../types';
import { formatCurrency, formatDate, resolveWorkOrderNumber } from '../utils/formatters';
import {
  Search,
  Plus,
  Printer,
  Edit2,
  Trash2,
  FileSpreadsheet,
  DollarSign,
  TrendingUp,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface MeasurementBulletinsViewProps {
  bulletins: MeasurementBulletin[];
  /** Lista de OS para resolver número legível (evita mostrar id interno os_xxx) */
  workOrders?: WorkOrder[];
  onNewBulletin: () => void;
  onEditBulletin: (bulletin: MeasurementBulletin) => void;
  onDeleteBulletin: (id: string) => void;
  onPrintBulletin: (bulletin: MeasurementBulletin) => void;
  /** Abre lançamento financeiro de recebimento a partir do BM */
  onLaunchFinancial?: (bulletin: MeasurementBulletin) => void;
}

export const MeasurementBulletinsView: React.FC<MeasurementBulletinsViewProps> = ({
  bulletins,
  workOrders = [],
  onNewBulletin,
  onEditBulletin,
  onDeleteBulletin,
  onPrintBulletin,
  onLaunchFinancial,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);

  /** Nº da OS legível — nunca o id interno alfanumérico */
  const osLabel = (b: MeasurementBulletin) =>
    resolveWorkOrderNumber({
      workOrderId: b.workOrderId,
      workOrderNumber: (b as any).workOrderNumber,
      workOrders,
    }) || '—';

  const filtered = bulletins.filter((b) => {
    const q = searchTerm.toLowerCase().trim();
    const hay = [
      b.id,
      (b as any).number,
      (b as any).bulletinNumber,
      b.title,
      b.clientName,
      b.workOrderId,
      (b as any).workOrderNumber,
      b.contractNumber,
      (b as any).contractRef,
    ]
      .filter(Boolean)
      .map((x) => String(x).toLowerCase())
      .join(' ');
    const matchesSearch = !q || hay.includes(q);
    const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (s: string) => {
    switch (s) {
      case 'invoiced':
        return <span className="text-emerald-400 font-bold">Faturado / NF Emitida</span>;
      case 'approved':
        return <span className="text-cyan-400 font-semibold">Aprovado pela Fiscalização</span>;
      case 'pending_approval':
        return <span className="text-amber-400 font-medium">Aguardando Validação</span>;
      case 'draft':
      default:
        return <span className="text-neutral-400 font-medium">Rascunho de Medição</span>;
    }
  };

  const totalMeasuredAll = bulletins.reduce(
    (acc, b) => acc + (Number(b.subtotalCurrentPeriod) || Number((b as any).subtotal) || Number((b as any).total) || 0),
    0,
  );
  const totalNetInvoiceAll = bulletins.reduce(
    (acc, b) => acc + (Number(b.netAmountToInvoice) || Number((b as any).total) || 0),
    0,
  );
  const totalRetentionsAll = bulletins.reduce(
    (acc, b) => acc + (Number(b.retentionAmount) || 0) + (Number(b.taxRetentionAmount) || 0),
    0,
  );

  const statusTabs = [
    { id: 'all', label: 'Todos', count: bulletins.length },
    { id: 'approved', label: 'Aprovados', count: bulletins.filter((b) => b.status === 'approved').length },
    { id: 'pending_approval', label: 'Em Validação', count: bulletins.filter((b) => b.status === 'pending_approval').length },
    { id: 'invoiced', label: 'Faturados', count: bulletins.filter((b) => b.status === 'invoiced').length },
    { id: 'draft', label: 'Rascunhos', count: bulletins.filter((b) => b.status === 'draft').length },
  ];

  return (
    <div className="space-y-2">
      {/* Toolbar compacto — só título + ação (sticky leve) */}
      <div className="page-toolbar page-toolbar--compact space-y-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-neutral-100 truncate">
              Boletins de Medição (BM)
            </h1>
            <p className="text-xs text-neutral-400 mt-0.5 hidden sm:block">
              Avanço físico-financeiro, retenções e liberação para NF
            </p>
          </div>
          <button
            onClick={onNewBulletin}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-4 py-3 text-sm font-semibold text-neutral-950 hover:bg-amber-400 shadow-sm shrink-0 min-h-[48px]"
          >
            <Plus className="h-4 w-4" />
            Novo BM
          </button>
        </div>
      </div>

      {/* KPI cards removidos desta página (BM) */}

      {/* Busca + filtros compactos */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2 sm:p-3 space-y-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar BM, cliente, OS..."
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 pl-9 pr-3 py-2.5 text-sm text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none min-h-[44px]"
            />
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="sm:hidden flex items-center gap-1 px-3 py-2.5 rounded-lg border border-neutral-700 text-neutral-300 text-sm min-h-[44px] shrink-0"
            aria-expanded={filtersOpen}
          >
            Filtros
            {filtersOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>

        <div
          className={`${
            filtersOpen ? 'flex' : 'hidden'
          } sm:flex flex-wrap items-center gap-1 overflow-x-auto pb-0.5`}
        >
          {statusTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap min-h-[40px] ${
                statusFilter === tab.id
                  ? 'bg-neutral-800 text-amber-400 border border-neutral-700 font-semibold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      {/* Lista */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-hidden shadow-sm">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500 space-y-2">
            <FileSpreadsheet className="h-8 w-8 text-neutral-600 mx-auto" />
            <p className="text-neutral-300 font-medium">Nenhum boletim encontrado.</p>
          </div>
        ) : (
          <>
            {/* Cards mobile */}
            <div className="sm:hidden divide-y divide-neutral-800">
              {filtered.map((b) => (
                <div key={b.id} className="p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-amber-400 text-sm">
                        BM {(b as any).bulletinNumber || b.id}
                      </div>
                      <div className="font-semibold text-neutral-100 truncate">{b.clientName}</div>
                      <div className="text-xs text-neutral-400 line-clamp-1">{b.title}</div>
                      <div className="text-xs text-neutral-500 mt-0.5 font-mono">
                        OS {osLabel(b)}
                        {b.contractNumber ? ` · ${b.contractNumber}` : ''}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold text-emerald-400 tabular-nums text-sm">
                        {formatCurrency(b.netAmountToInvoice)}
                      </div>
                      <div className="text-xs mt-0.5">{getStatusBadge(b.status || 'draft')}</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {onLaunchFinancial && (
                      <button
                        type="button"
                        onClick={() => onLaunchFinancial(b)}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-sm font-semibold px-3"
                        title="Lançar recebimento financeiro"
                      >
                        <DollarSign className="h-4 w-4" />
                        Receber
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onPrintBulletin(b)}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-neutral-700 text-neutral-300"
                      title="Imprimir"
                    >
                      <Printer className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditBulletin(b)}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-neutral-700 text-neutral-300"
                      title="Editar"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Excluir o boletim ${b.id}?`)) onDeleteBulletin(b.id);
                      }}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-neutral-700 text-red-400"
                      title="Excluir"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Tabela desktop */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-900 border-b border-neutral-800 text-neutral-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold w-24">Nº BM</th>
                    <th className="py-3 px-4 font-semibold">Cliente & Objeto</th>
                    <th className="py-3 px-4 font-semibold w-32">OS / Contrato</th>
                    <th className="py-3 px-4 font-semibold w-36">Período</th>
                    <th className="py-3 px-4 font-semibold text-right w-28">Subtotal</th>
                    <th className="py-3 px-4 font-semibold text-right w-36">Líquido NF-e</th>
                    <th className="py-3 px-4 font-semibold w-36">Status</th>
                    <th className="py-3 px-4 font-semibold text-right w-40">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/60">
                  {filtered.map((b) => (
                    <tr key={b.id} className="hover:bg-neutral-800/40 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400 whitespace-nowrap">
                        {b.id}
                        <div className="text-[10px] text-neutral-500 font-normal">
                          BM nº {(b as any).bulletinNumber}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-neutral-100">{b.clientName}</div>
                        <div className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">{b.title}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-neutral-300 whitespace-nowrap">
                        <div className="font-semibold text-neutral-200">{osLabel(b)}</div>
                        <div className="text-[10px] text-neutral-500">{b.contractNumber || ''}</div>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-300 whitespace-nowrap">
                        {formatDate(b.periodStart)} a {formatDate(b.periodEnd)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-neutral-300 tabular-nums whitespace-nowrap">
                        {formatCurrency(b.subtotalCurrentPeriod)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400 tabular-nums whitespace-nowrap">
                        {formatCurrency(b.netAmountToInvoice)}
                        {(Number(b.retentionAmount) > 0 || Number(b.taxRetentionAmount) > 0) && (
                          <div className="text-[10px] text-neutral-500 font-normal">
                            (-{formatCurrency((Number(b.retentionAmount) || 0) + (Number(b.taxRetentionAmount) || 0))} ret.)
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">{getStatusBadge(b.status || 'draft')}</td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {onLaunchFinancial && (
                            <button
                              onClick={() => onLaunchFinancial(b)}
                              title="Lançar no recebimento financeiro"
                              className="p-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-neutral-800 rounded transition-colors"
                            >
                              <DollarSign className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => onPrintBulletin(b)}
                            title="Imprimir BM"
                            className="p-1.5 text-neutral-400 hover:text-amber-400 hover:bg-neutral-800 rounded transition-colors"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => onEditBulletin(b)}
                            title="Editar"
                            className="p-1.5 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 rounded transition-colors"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Excluir o boletim ${b.id}?`)) onDeleteBulletin(b.id);
                            }}
                            title="Excluir"
                            className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-neutral-800 rounded transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
