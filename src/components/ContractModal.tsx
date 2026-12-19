import React, { useMemo, useState } from 'react';
import { Client, Contract, ContractPriceItem, ServiceItem, ShiftSchedule } from '../types';
import { storage } from '../services/storage';
import { formatCurrency } from '../utils/formatters';
import { shiftNormalHours } from '../utils/shiftCalc';
import { Plus, Trash2, X } from 'lucide-react';

interface ContractModalProps {
  contract?: Contract | null;
  clients: Client[];
  services: ServiceItem[];
  onClose: () => void;
  onSave: (contract: Contract) => void;
}

export const ContractModal: React.FC<ContractModalProps> = ({
  contract,
  clients,
  services,
  onClose,
  onSave,
}) => {
  const [formTab, setFormTab] = useState('geral');
  const isEditing = !!contract;
  const [id] = useState(contract?.id || `ctr_${Date.now()}`);
  const [number, setNumber] = useState(contract?.number || '');
  const [clientId, setClientId] = useState(contract?.clientId || clients[0]?.id || '');
  const [title, setTitle] = useState(contract?.title || '');
  const [startDate, setStartDate] = useState(contract?.startDate || new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(contract?.endDate || '');
  const [status, setStatus] = useState(contract?.status || 'active');
  const [notes, setNotes] = useState(contract?.notes || '');
  const [shifts, setShifts] = useState<ShiftSchedule[]>(() => {
    try { return storage.getShifts?.() || []; } catch { return []; }
  });
  const [shiftId, setShiftId] = useState(contract?.shiftId || '');
  const [newShiftName, setNewShiftName] = useState('');
  const [newEntry, setNewEntry] = useState('07:30');
  const [newExit, setNewExit] = useState('17:30');
  const [newBreak, setNewBreak] = useState(60);
  const [newOt, setNewOt] = useState(50);
  const [newWe, setNewWe] = useState(100);
  const [newHo, setNewHo] = useState(100);
  const [newNi, setNewNi] = useState(20);

  const [priceItems, setPriceItems] = useState<ContractPriceItem[]>(
    contract?.priceItems?.length
      ? contract.priceItems
      : [],
  );

  const clientName = useMemo(
    () => clients.find((c) => c.id === clientId)?.name || contract?.clientName || '',
    [clients, clientId, contract?.clientName],
  );

  const addFromCatalog = (serviceId: string) => {
    const srv = services.find((s) => s.id === serviceId);
    if (!srv) return;
    const item: ContractPriceItem = {
      id: `cpi_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      serviceId: srv.id,
      code: srv.code,
      description: (srv.title || srv.name || '').trim(),
      unit: srv.unit || 'm²',
      unitPrice: Number(srv.defaultPrice ?? srv.unitPrice ?? 0) || 0,
      unitCost: Number(srv.estimatedCost ?? srv.costPrice ?? 0) || 0,
      category: srv.category || 'Isolamento Térmico',
      isActive: true,
    };
    setPriceItems((prev) => [...prev, item]);
  };

  const addBlank = () => {
    setPriceItems((prev) => [
      ...prev,
      {
        id: `cpi_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        description: '',
        unit: 'm²',
        unitPrice: 0,
        unitCost: 0,
        category: 'Isolamento Térmico',
        isActive: true,
      },
    ]);
  };

  const updateItem = (index: number, field: keyof ContractPriceItem, value: string | number) => {
    setPriceItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const removeItem = (index: number) => {
    setPriceItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!number.trim() || !title.trim() || !clientId) {
      alert('Preencha número do contrato, título e cliente.');
      return;
    }
    onSave({
      id,
      number: number.trim(),
      clientId,
      clientName,
      title: title.trim(),
      startDate,
      endDate: endDate || undefined,
      status,
      notes: notes.trim() || undefined,
      shiftId: shiftId || undefined,
      shiftName: shifts.find((s) => s.id === shiftId)?.name,
      priceItems: priceItems.filter((p) => p.description.trim()),
      createdAt: contract?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="sap-object-page w-full min-h-[calc(100vh-2.75rem)] bg-[#f5f6f7] flex flex-col">
      <div className="w-full flex flex-col flex-1 min-h-0">
              <div className="bg-white border-b border-[#d9dde1] px-4 sm:px-6 py-2 shrink-0 sticky top-0 z-30">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-[#6a6d70] font-mono">{number || id} · {isEditing ? 'Alterar' : 'Incluir'}</p>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1d2d3e] tracking-tight">
              {isEditing ? 'Alterar Contrato' : 'Novo Contrato'}
            </h1>
            
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={onClose} className="text-sm font-semibold text-[#0064d9] hover:underline px-2 py-1">
              Voltar
            </button>
          </div>
        </div>
      </div>
<form onSubmit={handleSubmit} className="sap-form-body p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-300">Número do Contrato *</label>
              <input
                required
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="Ex: CT-2026-0142"
                className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-300">Cliente *</label>
              <select
                required
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500 focus:outline-none"
              >
                <option value="">Selecione...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-neutral-300">Título / Objeto *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Isolamento térmico de linhas de vapor — Planta XYZ"
                className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-300">Início</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-300">Término</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-neutral-300">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-sm text-neutral-100 focus:border-amber-500 focus:outline-none"
              >
                <option value="draft">Rascunho</option>
                <option value="active">Vigente</option>
                <option value="suspended">Suspenso</option>
                <option value="closed">Encerrado</option>
              </select>
            </div>
          </div>
      <div className="bg-white border-b border-[#d9dde1] px-4 sm:px-6 flex gap-1 overflow-x-auto shrink-0">
        {([['geral', 'Dados gerais'],
          ['precos', 'Tabela de preços']] as const).map(([tid, tlab]) => (
          <button
            key={tid}
            type="button"
            onClick={() => setFormTab(tid)}
            className={`px-3 py-3 text-sm font-semibold whitespace-nowrap border-b-2 ${
              formTab === tid ? 'border-[#0070f2] text-[#0070f2]' : 'border-transparent text-[#6a6d70]'
            }`}
          >
            {tlab}
          </button>
        ))}
      </div>

          <div className="border-t border-neutral-800 pt-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-neutral-100">Tabela de Preços do Contrato</h3>
                <p className="text-xs text-neutral-400">Itens e valores negociados só para este contrato</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {services.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        addFromCatalog(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="rounded-lg border border-neutral-700 bg-neutral-800 px-2.5 py-2 text-xs text-neutral-200"
                  >
                    <option value="" disabled>
                      + Do catálogo geral...
                    </option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title || s.name}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={addBlank}
                  className="inline-flex items-center gap-1 rounded-lg border border-neutral-700 bg-neutral-800 px-2.5 py-2 text-xs font-medium text-neutral-200 hover:bg-neutral-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Item manual
                </button>
              </div>
            </div>

            {priceItems.length === 0 ? (
              <p className="text-xs text-neutral-500 text-center py-6 border border-dashed border-neutral-700 rounded-lg">
                Nenhum item na tabela. Importe do catálogo ou adicione manualmente.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {priceItems.map((it, idx) => (
                  <div
                    key={it.id}
                    className="grid grid-cols-12 gap-2 items-start bg-neutral-800/40 border border-neutral-800 rounded-lg p-2"
                  >
                    <div className="col-span-12 sm:col-span-4">
                      <label className="text-[9px] uppercase text-neutral-500 block mb-0.5">Descrição</label>
                      <input
                        value={it.description}
                        onChange={(e) => updateItem(idx, 'description', e.target.value)}
                        placeholder="Descrição do serviço"
                        className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                    <div className="col-span-6 sm:col-span-2">
                      <label className="text-[9px] uppercase text-neutral-500 block mb-0.5">Cód. preço cliente</label>
                      <input
                        value={it.clientPriceCode || ''}
                        onChange={(e) => updateItem(idx, 'clientPriceCode', e.target.value)}
                        placeholder="Ex: PC-1042"
                        className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-xs font-mono text-cyan-300 focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-1">
                      <label className="text-[9px] uppercase text-neutral-500 block mb-0.5">Unid.</label>
                      <input
                        value={it.unit || ''}
                        onChange={(e) => updateItem(idx, 'unit', e.target.value)}
                        placeholder="Un"
                        className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-xs text-neutral-100 focus:outline-none text-center"
                      />
                    </div>
                    <div className="col-span-3 sm:col-span-2">
                      <label className="text-[9px] uppercase text-neutral-500 block mb-0.5">Preço (R$)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={it.unitPrice || ''}
                        onChange={(e) => updateItem(idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                        placeholder="0,00"
                        className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-xs font-mono text-amber-300 focus:outline-none text-right"
                      />
                    </div>
                    <div className="col-span-5 sm:col-span-2 flex flex-col justify-end">
                      <label className="text-[9px] uppercase text-neutral-500 block mb-0.5">Valor</label>
                      <span className="text-[11px] text-neutral-300 font-mono py-1.5 text-right block">
                        {formatCurrency(it.unitPrice || 0)}
                      </span>
                    </div>
                    <div className="col-span-1 flex items-end justify-end pb-1">
                      <button type="button" onClick={() => removeItem(idx)} className="p-1 text-neutral-500 hover:text-red-400" title="Remover">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1">
            
          <div className="space-y-2 border border-[#d9dde1] rounded-lg p-3 bg-white">
            <label className="text-xs font-semibold text-[#32363a]">Turno do contrato</label>
            <select
              value={shiftId}
              onChange={(e) => setShiftId(e.target.value)}
              className="w-full rounded border border-[#89919a] px-2 py-2 text-sm"
            >
              <option value="">— Selecionar turno —</option>
              {shifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.entryTime}–{s.exitTime} = {shiftNormalHours(s)}h) · extra {s.overtimePercent ?? 50}% · FS/Feriado {s.weekendPercent ?? 100}%/{s.holidayPercent ?? 100}% · not. {s.nightPercent ?? 20}%
                </option>
              ))}
            </select>
            <details className="text-xs text-[#6a6d70]">
              <summary className="cursor-pointer font-medium text-[#0070f2]">Cadastrar novo turno</summary>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                <input placeholder="Nome do turno" value={newShiftName} onChange={(e) => setNewShiftName(e.target.value)} className="rounded border px-2 py-1 col-span-2" />
                <input type="time" value={newEntry} onChange={(e) => setNewEntry(e.target.value)} className="rounded border px-2 py-1" title="Entrada" />
                <input type="time" value={newExit} onChange={(e) => setNewExit(e.target.value)} className="rounded border px-2 py-1" title="Saída" />
                <input type="number" value={newBreak} onChange={(e) => setNewBreak(Number(e.target.value)||0)} className="rounded border px-2 py-1" title="Intervalo min" placeholder="Intervalo min" />
                <div className="col-span-2 sm:col-span-4 text-[11px] text-[#32363a] bg-[#f5f6f7] border border-[#d9dde1] rounded px-2 py-1.5">
                  <strong>Horas Normais (total do turno):</strong>{' '}
                  {shiftNormalHours({ entryTime: newEntry, exitTime: newExit, breakMinutes: newBreak })} h
                  <span className="text-[#6a6d70]"> — saída − entrada − intervalo</span>
                </div>
                <input type="number" value={newOt} onChange={(e) => setNewOt(Number(e.target.value)||0)} className="rounded border px-2 py-1" title="% extra após horário" placeholder="% extra" />
                <input type="number" value={newWe} onChange={(e) => setNewWe(Number(e.target.value)||0)} className="rounded border px-2 py-1" title="% fim de semana" placeholder="% FS" />
                <input type="number" value={newHo} onChange={(e) => setNewHo(Number(e.target.value)||0)} className="rounded border px-2 py-1" title="% feriado" placeholder="% feriado" />
                <input type="number" value={newNi} onChange={(e) => setNewNi(Number(e.target.value)||0)} className="rounded border px-2 py-1" title="% noturno" placeholder="% noturno" />
                <button
                  type="button"
                  className="col-span-2 sm:col-span-4 rounded bg-[#0070f2] text-white px-3 py-1.5 font-semibold"
                  onClick={async () => {
                    if (!newShiftName.trim()) { alert('Informe o nome do turno'); return; }
                    const s: ShiftSchedule = {
                      id: `shift_${Date.now()}`,
                      name: newShiftName.trim(),
                      entryTime: newEntry,
                      exitTime: newExit,
                      breakMinutes: newBreak,
                      overtimePercent: newOt,
                      weekendPercent: newWe,
                      holidayPercent: newHo,
                      nightPercent: newNi,
                      nightStart: '22:00',
                      nightEnd: '05:00',
                      isActive: true,
                    };
                    try { await storage.saveShift?.(s); } catch (e) { console.error(e); }
                    setShifts((prev) => [...prev.filter((x) => x.id !== s.id), s]);
                    try { setShifts(storage.getShifts?.() || []); } catch { /* */ }
                    setShiftId(s.id);
                    setNewShiftName('');
                  }}
                >
                  Salvar turno
                </button>
              </div>
            </details>
          </div>
<label className="text-xs font-medium text-neutral-300">Observações</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 p-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-neutral-800 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800">
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-amber-500 px-5 py-2.5 text-xs font-bold text-neutral-950 hover:bg-amber-400 min-h-11"
            >
              Salvar Contrato e Preços
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
