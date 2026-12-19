import React, { useState } from 'react';
import { Contract } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import { FileStack, Plus, Edit2, Trash2, Search } from 'lucide-react';

interface ContractsViewProps {
  contracts: Contract[];
  onNew: () => void;
  onEdit: (c: Contract) => void;
  onDelete: (id: string) => void;
}

export const ContractsView: React.FC<ContractsViewProps> = ({ contracts, onNew, onEdit, onDelete }) => {
  const [search, setSearch] = useState('');

  const filtered = contracts.filter((c) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    const hay = [c.number, c.title, c.clientName, c.status]
      .filter(Boolean)
      .map((x) => String(x).toLowerCase())
      .join(' ');
    return hay.includes(q);
  });

  const statusLabel = (s?: string) => {
    switch (s) {
      case 'active':
        return <span className="text-emerald-400 font-semibold">Vigente</span>;
      case 'suspended':
        return <span className="text-amber-400">Suspenso</span>;
      case 'closed':
        return <span className="text-neutral-400">Encerrado</span>;
      default:
        return <span className="text-neutral-400">Rascunho</span>;
    }
  };

  return (
    <div className="space-y-2">
      <div className="page-toolbar space-y-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-neutral-100">Contratos e Tabelas de Preço</h1>
            <p className="text-xs text-neutral-400 mt-0.5">
              Cadastro individual de preços por contrato (isolamento térmico e demais serviços negociados)
            </p>
          </div>
          <button
            onClick={onNew}
            className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-neutral-950 hover:bg-amber-400 shadow-sm shrink-0 min-h-11"
          >
            <Plus className="h-4 w-4" />
            Novo Contrato
          </button>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-neutral-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por número, cliente ou título..."
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 pl-9 pr-3 py-2 text-sm text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-neutral-500">
            <FileStack className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm">Nenhum contrato cadastrado</p>
            <p className="text-xs mt-1">Crie um contrato e defina a tabela de preços específica</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-800/60 text-neutral-400 text-xs uppercase tracking-wide">
                <tr>
                  <th className="py-3 px-4">Contrato</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Vigência</th>
                  <th className="py-3 px-4 text-center">Itens</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {filtered.map((c) => {
                  const items = c.priceItems || [];
                  const avg =
                    items.length > 0
                      ? items.reduce((s, i) => s + (Number(i.unitPrice) || 0), 0) / items.length
                      : 0;
                  return (
                    <tr key={c.id} className="hover:bg-neutral-800/40">
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-amber-400 text-xs font-semibold">{c.number}</div>
                        <div className="font-medium text-neutral-100 mt-0.5">{c.title}</div>
                        {items.length > 0 && (
                          <div className="text-[11px] text-neutral-500 mt-0.5">
                            Preço médio item: {formatCurrency(avg)}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-neutral-300">{c.clientName || '—'}</td>
                      <td className="py-3.5 px-4 text-xs text-neutral-400">
                        {c.startDate ? formatDate(c.startDate) : '—'}
                        {c.endDate ? ` → ${formatDate(c.endDate)}` : ''}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono text-neutral-200">{items.length}</td>
                      <td className="py-3.5 px-4 text-xs">{statusLabel(c.status)}</td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => onEdit(c)}
                          className="p-2 text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800 rounded-lg"
                          title="Editar"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Excluir o contrato ${c.number}?`)) onDelete(c.id);
                          }}
                          className="p-2 text-neutral-400 hover:text-red-400 hover:bg-neutral-800 rounded-lg"
                          title="Excluir"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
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
