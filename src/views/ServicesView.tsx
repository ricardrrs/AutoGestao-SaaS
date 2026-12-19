import React, { useState } from 'react';
import { ServiceItem } from '../types';
import { formatCurrency } from '../utils/formatters';
import { Search, Plus, Edit2, Trash2, Tag } from 'lucide-react';

interface ServicesViewProps {
  services: ServiceItem[];
  onNewService: () => void;
  onEditService: (service: ServiceItem) => void;
  onDeleteService: (id: string) => void;
}

export const ServicesView: React.FC<ServicesViewProps> = ({
  services,
  onNewService,
  onEditService,
  onDeleteService,
}) => {
  const [typeFilter, setTypeFilter] = useState<'all' | 'service' | 'material' | 'labor'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const resolveType = (s: ServiceItem): 'service' | 'material' | 'labor' => {
    if (s.itemType) return s.itemType;
    const u = (s.unit || '').toLowerCase();
    const c = (s.category || '').toLowerCase();
    const n = `${s.title || ''} ${s.name || ''}`.toLowerCase();
    if (u === 'hh' || u === 'hora' || c.includes('mão de obra') || c.includes('mao de obra') || n.startsWith('hh')) return 'labor';
    if (c.includes('material') || c.includes('insumo') || c.includes('peça') || c.includes('peca')) return 'material';
    return 'service';
  };

  const filteredServices = services.filter((s) => {
    if (typeFilter !== 'all' && resolveType(s) !== typeFilter) return false;
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    const hay = [s.title, s.name, s.category, s.description, s.code, s.unit, s.itemType]
      .filter(Boolean)
      .map((x) => String(x).toLowerCase())
      .join(' ');
    return hay.includes(q);
  });

  return (
    <div className="space-y-0 catalog-list">
      <div className="page-toolbar space-y-1 catalog-toolbar">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-neutral-100">Catálogo: Serviços, Mão de Obra e Materiais</h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Padronize a precificação, unidades e margens operacionais para propostas e ordens de serviço
          </p>
        </div>
        <button
          onClick={onNewService}
          className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-neutral-950 transition-colors hover:bg-amber-400 shadow-sm shrink-0"
        >
          <Plus className="h-4 w-4" />
          Novo Item
        </button>
      </div>

      {/* Search */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2 h-4 w-4 text-neutral-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por serviço, categoria ou descrição técnica..."
            className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 pl-9 pr-3 py-2 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
          />
        </div>
      </div>
      </div>

      {/* Services Table */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-hidden mt-0 shadow-sm">
        {filteredServices.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-500">
            Nenhum serviço encontrado no catálogo.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-900 border-b border-neutral-800 text-neutral-400">
                <tr>
                  <th className="py-2 px-3 font-semibold">Serviço Técnico / Descrição</th>
                  <th className="py-2 px-3 font-semibold w-40">Categoria</th>
                  <th className="py-2 px-3 font-semibold w-24 text-center">Unidade</th>
                  <th className="py-2 px-3 font-semibold text-right w-32">Preço Venda</th>
                  <th className="py-2 px-3 font-semibold text-right w-32">Custo Base</th>
                  <th className="py-2 px-3 font-semibold text-center w-24">Fator</th>
                  <th className="py-2 px-3 font-semibold text-right w-32">Margem</th>
                  <th className="py-2 px-3 font-semibold text-right w-24">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {filteredServices.map((service) => {
                  const margin = (service.defaultPrice ?? service.unitPrice ?? 0) - (service.estimatedCost ?? service.costPrice ?? 0);
                  const marginPct =
                    (service.defaultPrice ?? service.unitPrice ?? 0) > 0
                      ? Math.round((margin / (service.defaultPrice ?? service.unitPrice ?? 0)) * 100)
                      : 0;

                  return (
                    <tr key={service.id} className="hover:bg-neutral-800/40 transition-colors">
                      <td className="py-2 px-3">
                        <div className="font-semibold text-neutral-100">{(service.title || service.name || "—")}</div>
                        {service.description && (
                          <div className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">
                            {service.description}
                          </div>
                        )}
                      </td>

                      <td className="py-2 px-3 text-neutral-300">
                        <span className="inline-flex items-center gap-1 text-xs">
                          <Tag className="h-3 w-3 text-neutral-500" />
                          {service.category}
                        </span>
                      </td>

                      <td className="py-2 px-3 text-center font-mono text-neutral-400">
                        {service.unit}
                      </td>

                      <td className="py-2 px-3 text-right font-mono font-bold text-amber-400 tabular-nums">
                        {formatCurrency((service.defaultPrice ?? service.unitPrice ?? 0))}
                      </td>

                      <td className="py-2 px-3 text-right font-mono text-neutral-400 tabular-nums">
                        {formatCurrency((service.estimatedCost ?? service.costPrice ?? 0))}
                      </td>

                      <td className="py-2 px-3 text-center font-mono text-neutral-300 tabular-nums">
                        {Number(service.criterionFactor ?? 1).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                      </td>

                      <td className="py-2 px-3 text-right font-mono font-semibold text-emerald-400 tabular-nums">
                        {formatCurrency(margin)}
                        <span className="text-[10px] text-neutral-500 ml-1">({marginPct}%)</span>
                      </td>

                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onEditService(service)}
                            title="Editar Serviço"
                            className="p-1.5 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 rounded transition-colors"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Excluir o serviço "${service.title || service.name || ''}" do catálogo?`)) {
                                onDeleteService(service.id);
                              }
                            }}
                            title="Excluir Serviço"
                            className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-neutral-800 rounded transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
