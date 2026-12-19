import React, { useState } from 'react';
import { TimeSheetReport } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import { storage } from '../services/storage';
import {
  Search,
  Plus,
  Printer,
  Edit2,
  Trash2,
  Clock,
  DollarSign,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface TimeSheetsViewProps {
  timeSheets: TimeSheetReport[];
  onNewTimeSheet: () => void;
  onEditTimeSheet: (report: TimeSheetReport) => void;
  onDeleteTimeSheet: (id: string) => void;
  onPrintTimeSheet: (report: TimeSheetReport) => void;
}

export const TimeSheetsView: React.FC<TimeSheetsViewProps> = ({
  timeSheets,
  onNewTimeSheet,
  onEditTimeSheet,
  onDeleteTimeSheet,
  onPrintTimeSheet,
}) => {
  const resolveOsNumber = (woId?: string | null, fallback?: string) => {
    if (fallback && !/^os[_-]/i.test(fallback) && !/^[a-z]+_[a-z0-9]+/i.test(fallback)) return fallback;
    if (!woId) return fallback || '—';
    try {
      const list = storage.getWorkOrders?.() || [];
      const wo = list.find((w: any) => w.id === woId || w.number === woId);
      return (wo?.number || fallback || woId) as string;
    } catch {
      return fallback || woId || '—';
    }
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filtered = timeSheets.filter((t) => {
    const matchesSearch =
      t.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.workOrderId.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (s: string) => {
    switch (s) {
      case 'invoiced':
        return <span className="text-emerald-400 font-bold">Faturado</span>;
      case 'approved':
        return <span className="text-cyan-400 font-semibold">Aprovado pelo Cliente</span>;
      case 'submitted':
        return <span className="text-amber-400 font-medium">Aguardando Aprovação</span>;
      case 'draft':
      default:
        return <span className="text-neutral-400 font-medium">Rascunho</span>;
    }
  };

  const totalBilledAll = timeSheets.reduce((acc, t) => acc + t.totalBilledAmount, 0);
  const totalHoursAll = timeSheets.reduce((acc, t) => acc + t.totalHours, 0);

  return (
    <div className="space-y-2">
      <div className="page-toolbar space-y-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-100">
            Demonstrativos de Horas Trabalhadas (DHT)
          </h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Apontamento de Homem-Hora (H/H), controle de horas normais e extras para faturamento de contratos
          </p>
        </div>
        <button
          onClick={onNewTimeSheet}
          className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-neutral-950 transition-colors hover:bg-amber-400 shadow-sm shrink-0"
        >
          <Plus className="h-4 w-4" />
          Novo Demonstrativo de Horas
        </button>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Volume Total Faturável em Horas</span>
            <DollarSign className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-emerald-400 tabular-nums">
            {formatCurrency(totalBilledAll)}
          </div>
          <div className="mt-1 text-xs text-neutral-400">
            Base total apurada em contratos ativos
          </div>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Carga Horária Total (H/H)</span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-neutral-100 tabular-nums">
            {totalHoursAll} horas
          </div>
          <div className="mt-1 text-xs text-neutral-400">
            Distribuídas em {timeSheets.length} demonstrativos
          </div>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Aprovações Pendentes</span>
            <AlertCircle className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-cyan-400 tabular-nums">
            {timeSheets.filter((t) => t.status === 'submitted').length} pendentes
          </div>
          <div className="mt-1 text-xs text-neutral-400">
            Aguardando validação do fiscal do cliente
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
              placeholder="Buscar por DHT, cliente, OS ou título..."
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 pl-9 pr-3 py-2 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1">
            {[
              { id: 'all', label: 'Todos', count: timeSheets.length },
              { id: 'approved', label: 'Aprovados', count: timeSheets.filter((t) => t.status === 'approved').length },
              { id: 'submitted', label: 'Aguardando', count: timeSheets.filter((t) => t.status === 'submitted').length },
              { id: 'invoiced', label: 'Faturados', count: timeSheets.filter((t) => t.status === 'invoiced').length },
              { id: 'draft', label: 'Rascunhos', count: timeSheets.filter((t) => t.status === 'draft').length },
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
            <Clock className="h-8 w-8 text-neutral-600 mx-auto" />
            <p className="text-neutral-300 font-medium">Nenhum demonstrativo de horas encontrado.</p>
            <p className="text-neutral-500">Crie um novo apontamento de homem-hora para faturar contratos de serviços.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-900 border-b border-neutral-800 text-neutral-400">
                <tr>
                  <th className="py-3 px-4 font-semibold w-28">Nº DHT</th>
                  <th className="py-3 px-4 font-semibold">Cliente & Descrição</th>
                  <th className="py-3 px-4 font-semibold w-32">OS Vinculada</th>
                  <th className="py-3 px-4 font-semibold w-36">Período</th>
                  <th className="py-3 px-4 font-semibold w-24 text-center">Horas</th>
                  <th className="py-3 px-4 font-semibold w-32">Status</th>
                  <th className="py-3 px-4 font-semibold text-right w-36">Valor Faturável</th>
                  <th className="py-3 px-4 font-semibold text-right w-28">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {filtered.map((report) => (
                  <tr key={report.id} className="hover:bg-neutral-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-amber-400 whitespace-nowrap">
                      {report.id}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-neutral-100">{report.clientName}</div>
                      <div className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">
                        {report.title}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-neutral-300 whitespace-nowrap">
                      {resolveOsNumber(report.workOrderId, (report as any).workOrderNumber)}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-neutral-400 whitespace-nowrap">
                      {formatDate(report.periodStart)} a {formatDate(report.periodEnd)}
                    </td>

                    <td className="py-3.5 px-4 text-center font-mono font-bold text-neutral-200">
                      {report.totalHours}h
                      <div className="text-[10px] text-neutral-500 font-normal">
                        {report.totalExtra50Hours + report.totalExtra100Hours > 0
                          ? `(${report.totalExtra50Hours + report.totalExtra100Hours}h extras)`
                          : 'normais'}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {getStatusBadge(report.status)}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400 tabular-nums whitespace-nowrap">
                      {formatCurrency(report.totalBilledAmount)}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onPrintTimeSheet(report)}
                          title="Imprimir / Salvar PDF"
                          className="p-1.5 text-neutral-400 hover:text-amber-400 hover:bg-neutral-800 rounded transition-colors"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onEditTimeSheet(report)}
                          title="Editar Apontamento"
                          className="p-1.5 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 rounded transition-colors"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Deseja excluir o demonstrativo ${report.id}?`)) {
                              onDeleteTimeSheet(report.id);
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
