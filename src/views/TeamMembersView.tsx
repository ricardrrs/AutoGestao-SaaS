import React, { useState } from 'react';
import { ServiceItem, TeamMember } from '../types';
import { formatCurrency } from '../utils/formatters';
import { Edit2, Plus, Search, Trash2, Users } from 'lucide-react';

interface TeamMembersViewProps {
  members: TeamMember[];
  services: ServiceItem[];
  onNew: () => void;
  onEdit: (m: TeamMember) => void;
  onDelete: (id: string) => void;
}

export const TeamMembersView: React.FC<TeamMembersViewProps> = ({
  members,
  services,
  onNew,
  onEdit,
  onDelete,
}) => {
  const [search, setSearch] = useState('');

  const filtered = members.filter((m) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return [m.name, m.role, m.serviceName, m.code]
      .filter(Boolean)
      .some((x) => String(x).toLowerCase().includes(q));
  });

  const serviceLabel = (m: TeamMember) => {
    const s = services.find((x) => x.id === m.serviceId);
    return s?.title || s?.name || m.serviceName || '—';
  };

  return (
    <div className="space-y-0 catalog-list">
      <div className="page-toolbar space-y-1 catalog-toolbar">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold text-neutral-100">Funcionários / Equipe</h1>
            <p className="text-xs text-neutral-400 mt-0.5">
              Membros vinculados às funções de mão de obra (hh) do catálogo — uso no RDO e apontamentos
            </p>
          </div>
          <button
            onClick={onNew}
            className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-neutral-950 hover:bg-amber-400 shadow-sm shrink-0 min-h-11"
          >
            <Plus className="h-4 w-4" />
            Novo Membro
          </button>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2 h-4 w-4 text-neutral-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, função, matrícula..."
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 pl-9 pr-3 py-2 text-sm text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-hidden mt-0">
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-neutral-500">
            <Users className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm">Nenhum membro cadastrado</p>
            <p className="text-xs mt-0">Cadastre a equipe e vincule à mão de obra (hh) do catálogo</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-800/60 text-neutral-400 text-xs uppercase tracking-wide">
                <tr>
                  <th className="py-2 px-3">Matrícula</th>
                  <th className="py-2 px-3">Nome</th>
                  <th className="py-2 px-3">Função</th>
                  <th className="py-2 px-3">Mão de Obra (catálogo)</th>
                  <th className="py-2 px-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-neutral-800/40">
                    <td className="py-2 px-3 font-mono text-xs text-amber-400">{m.code || '—'}</td>
                    <td className="py-2 px-3 text-neutral-100 font-medium">{m.name}</td>
                    <td className="py-2 px-3 text-neutral-300 text-xs">{m.role || '—'}</td>
                    <td className="py-2 px-3 text-neutral-400 text-xs">{serviceLabel(m)}</td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <button onClick={() => onEdit(m)} className="p-2 text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800 rounded-lg">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Excluir ${m.name}?`)) onDelete(m.id);
                        }}
                        className="p-2 text-neutral-400 hover:text-red-400 hover:bg-neutral-800 rounded-lg"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
