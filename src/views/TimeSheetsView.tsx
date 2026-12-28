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
      (t.id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      ((t as any).title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      ((t as any).clientName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      ((t as any).workOrderId || '').toLowerCase().includes(searchTerm.toLowerCase());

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

  return (
    <div className="space-y-2">
      <div className="page-toolbar space-y-1">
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
      </div>

      {/* KPI cards removidos desta página (DHT) */}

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

          <div className="flex items-center gap-1 overflow-x-auto">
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

      <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-hidden shadow-sm">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-500 space-y-2">
            <Clock className="h-8 w-8 text-neutral-600 mx-auto" />
            <p className="text-neutral-300 font-medium">Nenhum demonstrativo encontrado.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-900 border-b border-neutral-800 text-neutral-400">
                <tr>
                  <th className="py-3 px-4 font-semibold">ID / Título</th>
                  <th className="py-3 px-4 font-semibold">Cliente</th>
                  <th className="py-3 px-4 font-semibold">OS</th>
                  <th className="py-3 px-4 font-semibold text-right">Horas</th>
                  <th className="py-3 px-4 font-semibold text-right">Valor</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-neutral-800/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-amber-400">{t.id}</div>
                      <div className="text-neutral-300 text-[11px]">{(t as any).title}</div>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-100">{(t as any).clientName}</td>
                    <td className="py-3.5 px-4 font-mono text-neutral-300">
                      {resolveOsNumber((t as any).workOrderId, (t as any).workOrderNumber)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">{t.totalHours ?? 0}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-400">
                      {formatCurrency((t as any).totalBilledAmount || 0)}
                    </td>
                    <td className="py-3.5 px-4">{getStatusBadge(t.status || 'draft')}</td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => onPrintTimeSheet(t)} className="p-1.5 text-neutral-400 hover:text-amber-400 rounded">
                          <Printer className="h-4 w-4" />
                        </button>
                        <button onClick={() => onEditTimeSheet(t)} className="p-1.5 text-neutral-400 hover:text-neutral-200 rounded">
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Excluir ${t.id}?`)) onDeleteTimeSheet(t.id);
                          }}
                          className="p-1.5 text-neutral-400 hover:text-red-400 rounded"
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
