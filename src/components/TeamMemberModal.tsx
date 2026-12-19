import React, { useMemo, useState } from 'react';
import { ServiceItem, TeamMember } from '../types';
import { X } from 'lucide-react';

interface TeamMemberModalProps {
  member?: TeamMember | null;
  services: ServiceItem[];
  onClose: () => void;
  onSave: (m: TeamMember) => void;
}

function isLaborService(s: ServiceItem): boolean {
  const unit = (s.unit || '').toLowerCase();
  const cat = (s.category || '').toLowerCase();
  const name = `${s.title || ''} ${s.name || ''}`.toLowerCase();
  return (
    unit === 'hh' ||
    unit === 'hora' ||
    unit === 'h' ||
    cat.includes('mão de obra') ||
    cat.includes('mao de obra') ||
    name.includes('hh ') ||
    name.startsWith('hh')
  );
}

export const TeamMemberModal: React.FC<TeamMemberModalProps> = ({ member, services, onClose, onSave }) => {
  const [formTab, setFormTab] = useState('geral');
  const labor = useMemo(() => services.filter(isLaborService), [services]);
  const [id] = useState(member?.id || `tm_${Date.now()}`);
  const [name, setName] = useState(member?.name || '');
  const [role, setRole] = useState(member?.role || '');
  const [serviceId, setServiceId] = useState(member?.serviceId || labor[0]?.id || '');
  const [code, setCode] = useState(member?.code || member?.registration || member?.matricula || '');
  const [phone, setPhone] = useState(member?.phone || '');
  const [notes, setNotes] = useState(member?.notes || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Informe o nome do membro.');
      return;
    }
    const srv = services.find((s) => s.id === serviceId);
    const reg = code.trim() || undefined;
    onSave({
      id,
      name: name.trim(),
      role: role.trim() || srv?.title || srv?.name || 'Operacional',
      function: role.trim() || srv?.title || srv?.name || 'Operacional',
      serviceId: serviceId || undefined,
      serviceName: srv?.title || srv?.name,
      code: reg,
      registration: reg,
      matricula: reg,
      phone: phone.trim() || undefined,
      notes: notes.trim() || undefined,
      isActive: true,
      createdAt: member?.createdAt || new Date().toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/75 p-4 backdrop-blur-xs flex justify-center items-start">
      <div className="w-full flex flex-col flex-1 min-h-0">
        <div className="sap-form-header flex items-center justify-between sticky top-0 z-30">
          <div>
            <h2 className="text-base font-bold">{member ? 'Editar Membro' : 'Novo Membro da Equipe'}</h2>
            <p className="text-xs">Vinculado à mão de obra (hh) do catálogo</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 text-[#6a6d70] hover:text-[#1d2d3e] rounded-lg hover:bg-[#eff1f2]">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="sap-form-body p-3 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1 col-span-2 sm:col-span-1">
              <label className="text-xs font-medium text-neutral-300">Nome *</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500 focus:outline-none" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-300">Matrícula</label>
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="MAT-001" className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-sm font-mono text-neutral-100 focus:border-amber-500 focus:outline-none" />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-neutral-300">Função de mão de obra (catálogo) *</label>
            <select
              value={serviceId}
              onChange={(e) => {
                setServiceId(e.target.value);
                const s = services.find((x) => x.id === e.target.value);
                if (s && !role) setRole((s.title || s.name || '').replace(/^hh\s+/i, ''));
              }}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500 focus:outline-none"
            >
              <option value="">Selecione...</option>
              {labor.map((s) => (
                <option key={s.id} value={s.id}>
                  {(s.code ? `${s.code} · ` : '') + (s.title || s.name)} ({s.unit || 'hh'})
                </option>
              ))}
            </select>
            {labor.length === 0 && (
              <p className="text-[10px] text-amber-400">Cadastre itens de Mão de Obra (unidade hh/hora) no Catálogo de Serviços.</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-300">Cargo / Função (rótulo)</label>
              <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Encarregado, Isolador..." className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500 focus:outline-none" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-300">Telefone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500 focus:outline-none" />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-neutral-300">Observações</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 p-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none" />
          </div>
          <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800">
              Cancelar
            </button>
            <button type="submit" className="rounded-lg bg-amber-500 px-5 py-2.5 text-xs font-bold text-neutral-950 hover:bg-amber-400 min-h-11">
              Salvar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
