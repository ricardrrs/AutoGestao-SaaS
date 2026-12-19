import React, { useState } from 'react';
import { OSStatus, WorkOrder } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  Search,
  Plus,
  Printer,
  Edit2,
  Trash2,
  FileCheck,
} from 'lucide-react';

interface WorkOrdersViewProps {
  workOrders: WorkOrder[];
  onNewOrder: () => void;
  onEditOrder: (order: WorkOrder) => void;
  onDeleteOrder: (id: string) => void;
  onPrintOrder: (order: WorkOrder) => void;
  onUpdateStatus: (order: WorkOrder, newStatus: OSStatus) => void;
  onFaturarOrder?: (order: WorkOrder) => void;
}

export const WorkOrdersView: React.FC<WorkOrdersViewProps> = ({
  workOrders,
  onNewOrder,
  onEditOrder,
  onDeleteOrder,
  onPrintOrder,
  onUpdateStatus,
  onFaturarOrder,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  const filteredOrders = workOrders.filter((w) => {
    const q = searchTerm.toLowerCase().trim();
    const haystack = [
      w.id,
      w.number,
      w.title,
      w.clientName,
      w.technician,
      ...(Array.isArray(w.assignedTo) ? w.assignedTo : w.assignedTo ? [String(w.assignedTo)] : []),
    ]
      .filter(Boolean)
      .map((s) => String(s).toLowerCase())
      .join(' ');
    const matchesSearch = !q || haystack.includes(q) || haystack.split(' ').some((p) => p.includes(q));

    const matchesStatus = statusFilter === 'all' || w.status === statusFilter;
    const matchesPriority = priorityFilter === 'all' || w.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  const getStatusBadge = (status: OSStatus) => {
    switch (status) {
      case 'in_progress':
        return <span className="text-amber-400 font-medium">Em Execução</span>;
      case 'completed':
        return <span className="text-emerald-400 font-medium">Concluída</span>;
      case 'waiting_materials':
        return <span className="text-purple-400 font-medium">Aguardando Insumos</span>;
      case 'cancelled':
        return <span className="text-neutral-500 font-medium">Cancelada</span>;
      case 'pending':
      default:
        return <span className="text-blue-400 font-medium">Pendente</span>;
    }
  };

  const getPriorityText = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return <span className="text-red-400 font-semibold">Urgente</span>;
      case 'high':
        return <span className="text-orange-400 font-medium">Alta</span>;
      case 'medium':
        return <span className="text-neutral-300">Normal</span>;
      case 'low':
      default:
        return <span className="text-neutral-500">Baixa</span>;
    }
  };

  return (
    <div className="space-y-2">
      <div className="page-toolbar space-y-1">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-100">Ordens de Serviço (OS)</h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Gestão técnica, checklists em campo, insumos e comprovantes assinados
          </p>
        </div>
        <button
          onClick={onNewOrder}
          className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-neutral-950 transition-colors hover:bg-amber-400 shadow-sm shrink-0"
        >
          <Plus className="h-4 w-4" />
          Nova Ordem de Serviço
        </button>
      </div>

      {/* Filter and Search Bar (Zero-Pill Interactive Segmented Controls) */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3 space-y-2">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search box */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por OS, cliente, responsável técnico ou serviço..."
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 pl-9 pr-3 py-2 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          {/* Priority filter */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-neutral-400">Prioridade:</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="rounded-lg border border-neutral-700 bg-neutral-800 px-2.5 py-1.5 text-xs text-neutral-200 focus:border-amber-500 focus:outline-none"
            >
              <option value="all">Todas as Prioridades</option>
              <option value="urgent">Urgente</option>
              <option value="high">Alta</option>
              <option value="medium">Média / Normal</option>
              <option value="low">Baixa</option>
            </select>
          </div>
        </div>

        {/* Status Filter Tabs (Segmented Buttons) */}
        <div className="flex flex-wrap items-center gap-1 border-t border-neutral-800 pt-3">
          {[
            { id: 'all', label: 'Todas as OS', count: workOrders.length },
            { id: 'pending', label: 'Pendentes', count: workOrders.filter((w) => w.status === 'pending').length },
            { id: 'in_progress', label: 'Em Execução', count: workOrders.filter((w) => w.status === 'in_progress').length },
            { id: 'waiting_materials', label: 'Aguardando Insumos', count: workOrders.filter((w) => w.status === 'waiting_materials').length },
            { id: 'completed', label: 'Concluídas', count: workOrders.filter((w) => w.status === 'completed').length },
            { id: 'cancelled', label: 'Canceladas', count: workOrders.filter((w) => w.status === 'cancelled').length },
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

      {/* High-density Work Orders Table */}
      </div>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-hidden shadow-sm">
        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileCheck className="h-10 w-10 text-neutral-600 mx-auto" />
            <p className="text-sm font-medium text-neutral-300">Nenhuma ordem de serviço encontrada.</p>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto">
              Ajuste seus filtros de busca ou cadastre uma nova ordem de serviço para sua equipe técnica.
            </p>
            <button
              onClick={onNewOrder}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-neutral-950 hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" />
              Criar Primeira OS
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-900 border-b border-neutral-800 text-neutral-400">
                <tr>
                  <th className="py-3 px-4 font-semibold w-28">Nº OS</th>
                  <th className="py-3 px-4 font-semibold">Cliente & Objeto do Serviço</th>
                  <th className="py-3 px-4 font-semibold w-40">Responsável</th>
                  <th className="py-3 px-4 font-semibold w-24">Prioridade</th>
                  <th className="py-3 px-4 font-semibold w-36">Status</th>
                  <th className="py-3 px-4 font-semibold w-28">Prazo</th>
                  <th className="py-3 px-4 font-semibold text-right w-32">Valor Total</th>
                  <th className="py-3 px-4 font-semibold text-right w-36">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {filteredOrders.map((order) => {
                  const completedTasks = order.checklist?.filter((c) => c.completed).length || 0;
                  const totalTasks = order.checklist?.length || 0;

                  return (
                    <tr key={order.id} className="hover:bg-neutral-800/40 transition-colors">
                      {/* OS ID */}
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400 whitespace-nowrap">
                        {order.number || order.id}
                        {order.quoteId && (
                          <div className="text-[10px] text-neutral-500 font-normal">
                            Origem: {order.quoteId}
                          </div>
                        )}
                      </td>

                      {/* Title & Client */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-neutral-100 line-clamp-1">{order.title}</div>
                        <div className="text-[11px] text-neutral-400 mt-0.5 flex items-center gap-2">
                          <span>{order.clientName}</span>
                          {totalTasks > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-neutral-400">
                                Checklist: {completedTasks}/{totalTasks}
                              </span>
                            </>
                          )}
                          {order.clientSignature && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-400">Assinada pelo cliente</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* Technician */}
                      <td className="py-3.5 px-4 text-neutral-300 whitespace-nowrap">
                        {order.technician}
                      </td>

                      {/* Priority */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {getPriorityText(order.priority)}
                      </td>

                      {/* Status Selector */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
                          value={order.status}
                          onChange={(e) => onUpdateStatus(order, e.target.value as OSStatus)}
                          className="bg-neutral-800 border border-neutral-700 text-neutral-200 rounded px-2 py-1 text-xs focus:outline-none focus:border-amber-500"
                        >
                          <option value="pending">Pendente</option>
                          <option value="in_progress">Em Execução</option>
                          <option value="waiting_materials">Aguardando Insumos</option>
                          <option value="completed">Concluída</option>
                          <option value="cancelled">Cancelada</option>
                        </select>
                      </td>

                      {/* Date */}
                      <td className="py-3.5 px-4 font-mono text-neutral-400 whitespace-nowrap">
                        {formatDate(order.expectedEndDate)}
                      </td>

                      {/* Price */}
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-neutral-100 tabular-nums whitespace-nowrap">
                        {formatCurrency(order.totalPrice)}
                        <div className="text-[10px] text-neutral-500 font-normal">
                          {order.paymentStatus === 'paid' ? (
                            <span className="text-emerald-400">Quitado</span>
                          ) : order.paymentStatus === 'partial' ? (
                            <span className="text-amber-400">Parcial</span>
                          ) : (
                            <span>A Faturar</span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {onFaturarOrder && order.paymentStatus !== 'paid' && (
                            <button
                              type="button"
                              onClick={() => onFaturarOrder(order)}
                              title="Faturar — gerar Boletim de Medição (BM) com dados da OS"
                              className="flex items-center gap-1 rounded bg-emerald-500/10 border border-emerald-500/30 px-2 py-1 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-500 hover:text-neutral-950 transition-colors"
                            >
                              <FileCheck className="h-3.5 w-3.5" />
                              Faturar
                            </button>
                          )}
                          <button
                            onClick={() => onPrintOrder(order)}
                            title="Imprimir ou Salvar PDF da OS"
                            className="p-1.5 text-neutral-400 hover:text-amber-400 hover:bg-neutral-800 rounded transition-colors"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => onEditOrder(order)}
                            title="Editar Ordem de Serviço"
                            className="p-1.5 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 rounded transition-colors"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Deseja realmente excluir a ordem de serviço ${order.id}?`)) {
                                onDeleteOrder(order.id);
                              }
                            }}
                            title="Excluir OS"
                            className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-neutral-800 rounded transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
