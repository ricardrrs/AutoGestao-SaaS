import React, { useState } from 'react';
import { Client, EquipmentTag } from '../types';
import { X, Tag } from 'lucide-react';

interface Props {
  equipment?: EquipmentTag | null;
  clients: Client[];
  onClose: () => void;
  onSave: (item: EquipmentTag) => void | Promise<void>;
}

const field = 'w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#1d2d3e] focus:border-[#0070f2] focus:outline-none';

export const EquipmentTagModal: React.FC<Props> = ({ equipment, clients, onClose, onSave }) => {
  const [code, setCode] = useState((equipment as any)?.tag || equipment?.code || '');
  const [name, setName] = useState(equipment?.name || '');
  const [clientId, setClientId] = useState(equipment?.clientId || clients[0]?.id || '');
  const [location, setLocation] = useState(equipment?.location || '');
  const [notes, setNotes] = useState(equipment?.notes || '');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === clientId);
    await onSave({
      id: equipment?.id || `tag_${Date.now().toString(36)}`,
      code: code.trim(),
      tag: code.trim(),
      name: name.trim() || code.trim(),
      clientId,
      clientName: client?.name || equipment?.clientName || '',
      location: location.trim(),
      notes: notes.trim(),
      isActive: true,
      createdAt: equipment?.createdAt || new Date().toISOString(),
    } as any);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 overflow-y-auto">
      <form onSubmit={submit} className="w-full max-w-lg my-6 bg-white rounded-xl border border-[#d9dde1] shadow-xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#d9dde1]">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#0070f2]" />
            <h2 className="text-sm font-bold text-[#1d2d3e]">{equipment ? 'Alterar TAG' : 'Nova TAG'}</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-[#6a6d70] hover:bg-[#eaecee] rounded-lg"><X className="h-4 w-4" /></button>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <label className="text-xs text-[#556b82]">Cliente</label>
            <select className={field} value={clientId} onChange={(e) => setClientId(e.target.value)}>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[#556b82]">TAG / Código *</label>
              <input required className={field} value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-[#556b82]">Nome</label>
              <input className={field} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-xs text-[#556b82]">Localização</label>
            <input className={field} value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-[#556b82]">Observações</label>
            <textarea rows={2} className={field} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <div className="flex justify-end gap-2 px-4 py-3 border-t border-[#d9dde1]">
          <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs border border-[#d9dde1] rounded-lg">Cancelar</button>
          <button type="submit" className="px-3 py-1.5 text-xs font-semibold bg-[#0070f2] text-white rounded-lg">Salvar</button>
        </div>
      </form>
    </div>
  );
};
