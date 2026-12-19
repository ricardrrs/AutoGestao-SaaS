import React, { useMemo, useState } from "react";
import { Client, EquipmentTag } from "../types";
import { Boxes, Edit2, Plus, Search, Trash2 } from "lucide-react";

interface Props {
  equipmentTags: EquipmentTag[];
  clients: Client[];
  onNewTag: () => void;
  onEditTag: (t: EquipmentTag) => void;
  onDeleteTag: (id: string) => void;
}

/** Somente cadastro de TAG do cliente (sem equipamentos/itens/MO) */
export const EquipmentTagsView: React.FC<Props> = ({
  equipmentTags,
  clients,
  onNewTag,
  onEditTag,
  onDeleteTag,
}) => {
  const [search, setSearch] = useState("");
  const [filterClient, setFilterClient] = useState("");

  const tags = useMemo(() => {
    return equipmentTags.filter((t) => {
      if (filterClient && t.clientId !== filterClient) return false;
      const q = search.toLowerCase().trim();
      if (!q) return true;
      const hay = [t.tag, t.name, t.location, t.clientName]
        .filter(Boolean)
        .map((x) => String(x).toLowerCase())
        .join(" ");
      return hay.includes(q);
    });
  }, [equipmentTags, search, filterClient]);

  return (
    <div className="space-y-2">
      <div className="page-toolbar space-y-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#1d2d3e]">TAGs do cliente</h1>
            <p className="text-xs text-[#6a6d70] mt-0.5">
              Padronização de TAG por fábrica/indústria. Equipamentos, itens e MO são lançados no orçamento/proposta (vários por TAG).
            </p>
          </div>
          <button
            onClick={onNewTag}
            className="flex items-center gap-1.5 rounded-lg bg-[#0070f2] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0064d9] min-h-11"
          >
            <Plus className="h-4 w-4" /> Novo TAG
          </button>
        </div>

        <div className="rounded-lg border border-[#d9dde1] bg-white p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6a6d70]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar TAG, descrição, local..."
              className="w-full rounded border border-[#89919a] bg-white pl-9 pr-3 py-2 text-sm focus:border-[#0070f2] focus:outline-none"
            />
          </div>
          <select
            value={filterClient}
            onChange={(e) => setFilterClient(e.target.value)}
            className="rounded border border-[#89919a] bg-white px-2 py-2 text-sm focus:border-[#0070f2] focus:outline-none"
          >
            <option value="">Todos os clientes</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-lg border border-[#d9dde1] bg-white overflow-hidden">
        {tags.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#6a6d70]">
            <Boxes className="h-8 w-8 mx-auto mb-2 opacity-40" />
            Nenhum TAG cadastrado para o filtro atual.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#eff1f2] text-[#556b82] border-b border-[#d9dde1]">
                <tr>
                  <th className="py-2 px-3 font-semibold">Cliente</th>
                  <th className="py-2 px-3 font-semibold">TAG</th>
                  <th className="py-2 px-3 font-semibold">Descrição</th>
                  <th className="py-2 px-3 font-semibold">Local</th>
                  <th className="py-2 px-3 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {tags.map((t) => (
                  <tr key={t.id} className="border-b border-[#eff1f2] hover:bg-[#f5f6f7]">
                    <td className="py-2.5 px-3 text-[#32363a]">{t.clientName || "—"}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-[#0070f2]">{t.tag || t.code || "—"}</td>
                    <td className="py-2.5 px-3 text-[#32363a]">{t.name || "—"}</td>
                    <td className="py-2.5 px-3 text-[#6a6d70]">{t.location || "—"}</td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => onEditTag(t)}
                        className="p-1.5 text-[#6a6d70] hover:text-[#0070f2] rounded"
                        title="Editar"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Excluir TAG ${t.tag || t.name}?`)) onDeleteTag(t.id);
                        }}
                        className="p-1.5 text-[#6a6d70] hover:text-red-500 rounded"
                        title="Excluir"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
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
