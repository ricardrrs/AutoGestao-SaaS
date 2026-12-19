import React, { useState } from 'react';
import { Client, EquipmentTag, LaunchAsset } from '../types';
import { X, Boxes } from 'lucide-react';

interface Props {
  asset?: LaunchAsset | null;
  tags: EquipmentTag[];
  clients: Client[];
  defaultTagId?: string;
  onClose: () => void;
  onSave: (item: any) => void | Promise<void>;
}

const field = 'w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#1d2d3e] focus:border-[#0070f2] focus:outline-none';

export const LaunchAssetModal: React.FC<Props> = ({ asset, tags, clients, defaultTagId, onClose, onSave }) => {
  const [tagId, setTagId] = useState(asset?.tagId || defaultTagId || tags[0]?.id || '');
  const [code, setCode] = useState(asset?.code || '');
  const [name, setName] = useState(asset?.name || '');
  const [assetType, setAssetType] = useState(asset?.assetType || 'tubulacao');
  const [unit, setUnit] = useState(asset?.unit || 'm');
  const [notes, setNotes] = useState(asset?.notes || '');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const tag = tags.find((t) => t.id === tagId);
    const client = clients.find((c) => c.id === (tag?.clientId || asset?.clientId));
    await onSave({
      id: asset?.id || `la_${Date.now().toString(36)}`,
      tagId,
      tagCode: tag?.code || (tag as any)?.tag || '',
      tagName: tag?.name || '',
      clientId: tag?.clientId || client?.id || '',
      clientName: tag?.clientName || client?.name || '',
      assetType,
      code: code.trim(),
      name: name.trim() || code.trim(),
      unit,
      notes: notes.trim(),
      isActive: true,
      createdAt: asset?.createdAt || new Date().toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 overflow-y-auto">
      <form onSubmit={submit} className="w-full max-w-lg my-6 bg-white rounded-xl border border-[#d9dde1] shadow-xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#d9dde1]">
          <div className="flex items-center gap-2">
            <Boxes className="h-4 w-4 text-[#0070f2]" />
            <h2 className="text-sm font-bold text-[#1d2d3e]">{asset ? 'Alterar lançamento' : 'Novo item de lançamento'}</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-[#6a6d70] hover:bg-[#eaecee] rounded-lg"><X className="h-4 w-4" /></button>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <label className="text-xs text-[#556b82]">TAG</label>
            <select className={field} value={tagId} onChange={(e) => setTagId(e.target.value)}>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>{(t as any).tag || t.code || t.id} — {t.name || t.clientName}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[#556b82]">Código *</label>
              <input required className={field} value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-[#556b82]">Nome</label>
              <input className={field} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-[#556b82]">Tipo</label>
              <input className={field} value={assetType} onChange={(e) => setAssetType(e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-[#556b82]">Unidade</label>
              <input className={field} value={unit} onChange={(e) => setUnit(e.target.value)} />
            </div>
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
