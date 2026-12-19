import React, { useState } from 'react';
import { MeasurementBulletin } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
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
} from 'lucide-react';

interface MeasurementBulletinsViewProps {
  bulletins: MeasurementBulletin[];
  onNewBulletin: () => void;
  onEditBulletin: (bulletin: MeasurementBulletin) => void;
  onDeleteBulletin: (id: string) => void;
  onPrintBulletin: (bulletin: MeasurementBulletin) => void;
}

export const MeasurementBulletinsView: React.FC<MeasurementBulletinsViewProps> = ({
  bulletins,
  onNewBulletin,
  onEditBulletin,
  onDeleteBulletin,
  onPrintBulletin,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filtered = bulletins.filter((b) => {
    const q = searchTerm.toLowerCase().trim();
    const hay = [
      b.id,
      b.number,
      b.bulletinNumber,
      b.title,
      b.clientName,
      b.workOrderId,
      b.workOrderNumber,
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

  const totalMeasuredAll = bulletins.reduce((acc, b) => acc + (Number(b.subtotalCurrentPeriod) || Number(b.subtotal) || Number(b.total) || 0), 0);
  const totalNetInvoiceAll = bulletins.reduce((acc, b) => acc + (Number(b.netAmountToInvoice) || Number(b.total) || 0), 0);
  const totalRetentionsAll = bulletins.reduce((acc, b) => acc + (Number(b.retentionAmount) || 0) + (Number(b.taxRetentionAmount) || 0), 0);

  return (
    <div className="space-y-2">
      <div className="page-toolbar space-y-1">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-100">
            Boletins de Medição de Serviços (BM)
          </h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Acompanhamento de avanço físico-financeiro, retenções contratuais e liberação para emissão de Nota Fiscal
          </p>
        </div>
        <button
          onClick={onNewBulletin}
          className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-neutral-950 transition-colors hover:bg-amber-400 shadow-sm shrink-0"
        >
          <Plus className="h-4 w-4" />
          Novo Boletim de Medição
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Total Bruto Medido</span>
            <TrendingUp className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-neutral-100 tabular-nums">
            {formatCurrency(totalMeasuredAll)}
          </div>
          <div className="mt-1 text-xs text-neutral-400">
            Soma dos boletins de medição apurados
          </div>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Retenções Técnicas & Tributárias</span>
            <ShieldCheck className="h-4 w-4 text-purple-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-neutral-300 tabular-nums">
            {formatCurrency(totalRetentionsAll)}
          </div>
          <div className="mt-1 text-xs text-neutral-400">
            Retenções de garantia e impostos deduzidos
          </div>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Valor Líquido Liberado para NF-e</span>
            <DollarSign className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
            {formatCurrency(totalNetInvoiceAll)}
          </div>
          <div className="mt-1 text-xs text-neutral-400">
            Apto para faturamento imediato
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3 space-y-2">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por BM, contrato, cliente ou OS..."
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 pl-9 pr-3 py-2 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1">
            {[
              { id: 'all', label: 'Todos os BM', count: bulletins.length },
              { id: 'approved', label: 'Aprovados', count: bulletins.filter((b) => b.status === 'approved').length },
              { id: 'pending_approval', label: 'Em Validação', count: bulletins.filter((b) => b.status === 'pending_approval').length },
              { id: 'invoiced', label: 'Faturados', count: bulletins.filter((b) => b.status === 'invoiced').length },
              { id: 'draft', label: 'Rascunhos', count: bulletins.filter((b) => b.status === 'draft').length },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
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
      </div>

            </div>

{/* Table */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-hidden shadow-sm">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-500 space-y-2">
            <FileSpreadsheet className="h-8 w-8 text-neutral-600 mx-auto" />
            <p className="text-neutral-300 font-medium">Nenhum boletim de medição encontrado.</p>
            <p className="text-neutral-500">Gere medições periódicas de avanço físico para aprovação com o cliente.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-900 border-b border-neutral-800 text-neutral-400">
                <tr>
                  <th className="py-3 px-4 font-semibold w-24">Nº BM</th>
                  <th className="py-3 px-4 font-semibold">Cliente & Objeto da Medição</th>
                  <th className="py-3 px-4 font-semibold w-32">OS / Contrato</th>
                  <th className="py-3 px-4 font-semibold w-36">Período Medido</th>
                  <th className="py-3 px-4 font-semibold text-right w-28">Subtotal</th>
                  <th className="py-3 px-4 font-semibold text-right w-36">Líquido NF-e</th>
                  <th className="py-3 px-4 font-semibold w-36">Status</th>
                  <th className="py-3 px-4 font-semibold text-right w-28">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-neutral-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-amber-400 whitespace-nowrap">
                      {b.id}
                      <div className="text-[10px] text-neutral-500 font-normal">
                        BM nº {b.bulletinNumber}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-neutral-100">{b.clientName}</div>
                      <div className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">
                        {b.title}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-neutral-300 whitespace-nowrap">
                      <div>{(() => {
                        const n = ((b as any).workOrderNumber || '').trim();
                        if (n && !/^os[_-]/i.test(n)) return n;
                        const id = (b.workOrderId || '').trim();
                        if (id && !/^os[_-]/i.test(id)) return id;
                        return n || id || '—';
                      })()}</div>
                      {b.contractRef && (
                        <div className="text-[10px] text-neutral-500">{b.contractRef}</div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-neutral-400 whitespace-nowrap">
                      {formatDate(b.periodStart)} a {formatDate(b.periodEnd)}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-neutral-300 tabular-nums whitespace-nowrap">
                      {formatCurrency(b.subtotalCurrentPeriod)}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400 tabular-nums whitespace-nowrap">
                      {formatCurrency(b.netAmountToInvoice)}
                      {(b.retentionAmount > 0 || b.taxRetentionAmount > 0) && (
                        <div className="text-[10px] text-neutral-500 font-normal">
                          (-{formatCurrency(b.retentionAmount + b.taxRetentionAmount)} ret.)
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {getStatusBadge(b.status)}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onPrintBulletin(b)}
                          title="Imprimir / Salvar Boletim de Medição em PDF"
                          className="p-1.5 text-neutral-400 hover:text-amber-400 hover:bg-neutral-800 rounded transition-colors"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onEditBulletin(b)}
                          title="Editar Boletim de Medição"
                          className="p-1.5 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 rounded transition-colors"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Deseja excluir o boletim de medição ${b.id}?`)) {
                              onDeleteBulletin(b.id);
                            }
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
        )}
      </div>
    </div>
  );
};
