import React, { useState } from 'react';
import { DailyReport, ServiceItem, ShiftSchedule, TimeSheetItem, TimeSheetReport, WorkOrder } from '../types';
import { calcAmount, calcHoursFromShift, DEFAULT_SHIFT, formatShiftLabel, parseShiftTimes } from '../utils/shiftCalc';
import { storage } from '../services/storage';
import { formatCurrency } from '../utils/formatters';
import { X, Plus, Trash2, PenTool } from 'lucide-react';
import { SignaturePad } from './SignaturePad';

interface TimeSheetModalProps {
  report?: TimeSheetReport | null;
  workOrders: WorkOrder[];
  services?: ServiceItem[];
  dailyReports?: DailyReport[];
  onClose: () => void;
  onSave: (report: TimeSheetReport) => void;
}

export const TimeSheetModal: React.FC<TimeSheetModalProps> = ({
  report,
  workOrders,
  services = [],
  dailyReports = [],
  onClose,
  onSave,
}) => {
  const [formTab, setFormTab] = useState('geral');
  const isEditing = !!report;
  const currentYear = new Date().getFullYear();

  const [id] = useState(
    report?.id || `DHT-${currentYear}-${String(storage.getTimeSheets().length + 1).padStart(3, '0')}`
  );
  const [workOrderId, setWorkOrderId] = useState(report?.workOrderId || workOrders[0]?.id || '');
  const [title, setTitle] = useState(
    report?.title || 'Demonstrativo de Homem-Hora (H/H) de Campo para Faturamento'
  );
  const [periodStart, setPeriodStart] = useState(
    report?.periodStart || new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]
  );
  const [periodEnd, setPeriodEnd] = useState(
    report?.periodEnd || new Date().toISOString().split('T')[0]
  );
  const [status, setStatus] = useState<'draft' | 'submitted' | 'approved' | 'invoiced'>(
    report?.status || 'draft'
  );
  const [notes, setNotes] = useState(
    report?.notes || 'Horas apuradas conforme apontamento diário e controle de portaria da contratante.'
  );

  const [items, setItems] = useState<TimeSheetItem[]>(
    report?.items || [
      {
        id: `tsh_${Date.now()}_1`,
        date: new Date().toISOString().split('T')[0],
        professionalName: 'Carlos Menezes',
        role: 'Encarregado / Líder Técnico',
        startTime: '07:30',
        endTime: '17:30',
        breakMinutes: 60,
        normalHours: 8,
        extraHours50: 1,
        extraHours100: 0,
        hourlyRate: 75.0,
        totalHours: 9,
        totalAmount: 712.5,
        taskDescription: 'Montagem mecânica e liberação de área de caldeira.',
      },
      {
        id: `tsh_${Date.now()}_2`,
        date: new Date().toISOString().split('T')[0],
        professionalName: 'Marcos Vinicius',
        role: 'Funileiro Industrial',
        startTime: '07:30',
        endTime: '17:30',
        breakMinutes: 60,
        normalHours: 8,
        extraHours50: 1,
        extraHours100: 0,
        hourlyRate: 58.0,
        totalHours: 9,
        totalAmount: 551.0,
        taskDescription: 'Conformação de chapas de alumínio e curvas de gomos.',
      },
    ]
  );

  const [clientApproverName, setClientApproverName] = useState(report?.clientApproverName || '');
  const [clientApproverRole, setClientApproverRole] = useState(report?.clientApproverRole || 'Supervisor / Fiscal');
  const [requesterId, setRequesterId] = useState(report?.requesterId || '');
  const [clientApprovalSignature, setClientApprovalSignature] = useState(
    report?.clientApprovalSignature || ''
  );
  const [contractorSignature, setContractorSignature] = useState(report?.contractorSignature || '');
  const [signatureMode, setSignatureMode] = useState<'contractor' | 'client' | null>(null);

  // Calculations
  const totalNormalHours = items.reduce((acc, i) => acc + (Number(i.normalHours) || 0), 0);
  const totalExtra50Hours = items.reduce((acc, i) => acc + (Number(i.extraHours50) || 0), 0);
  const totalExtra100Hours = items.reduce((acc, i) => acc + (Number(i.extraHours100) || 0), 0);
  const totalHours = items.reduce((acc, i) => acc + (Number(i.totalHours) || 0), 0);
  const totalBilledAmount = items.reduce((acc, i) => acc + (Number(i.totalAmount) || 0), 0);

  const handleAddItem = () => {
    const newItem: TimeSheetItem = {
      id: `tsh_${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      professionalName: 'Novo Profissional',
      role: 'Montador Especialista',
      startTime: '07:30',
      endTime: '17:30',
      breakMinutes: 60,
      normalHours: 8,
      extraHours50: 0,
      extraHours100: 0,
      hourlyRate: 48.0,
      totalHours: 8,
      totalAmount: 384.0,
      taskDescription: 'Serviços de isolamento térmico em tubulações industriais.',
    };
    setItems([...items, newItem]);
  };

  const updateItem = (index: number, field: keyof TimeSheetItem, val: any) => {
    const list = [...items];
    const item = { ...list[index], [field]: val };

    const norm = field === 'normalHours' ? Number(val) || 0 : item.normalHours;
    const ex50 = field === 'extraHours50' ? Number(val) || 0 : item.extraHours50;
    const ex100 = field === 'extraHours100' ? Number(val) || 0 : item.extraHours100;
    const rate = field === 'hourlyRate' ? Number(val) || 0 : item.hourlyRate;

    item.totalHours = norm + ex50 + ex100;
    const nightH = field === 'nightHours' ? Number(val) || 0 : Number(item.nightHours) || 0;
    item.totalAmount = calcAmount({
      normalHours: norm,
      extraHours50: ex50,
      extraHours100: ex100,
      nightHours: nightH,
      hourlyRate: rate,
      overtimePercent: Number(item.overtimePercent) || 50,
      weekendPercent: Number(item.weekendPercent) || 100,
      holidayPercent: Number(item.holidayPercent) || 100,
      nightPercent: Number(item.nightPercent) || Number(activeShift.nightPercent) || 20,
      isHoliday: !!item.isHoliday,
    });

    list[index] = item;
    setItems(list);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  

  const resolveContractShift = (woId?: string) => {
    if (!woId) return DEFAULT_SHIFT;
    try {
      const wo = workOrders.find((w) => w.id === woId || (w as any).number === woId);
      const shifts = storage.getShifts?.() || [];
      const contracts = storage.getContracts?.() || [];
      const ctr = contracts.find(
        (c: any) =>
          c.number === (wo as any)?.contractNumber ||
          c.contractNumber === (wo as any)?.contractNumber ||
          c.id === (wo as any)?.contractId,
      );
      if (ctr?.shiftId) {
        const s = shifts.find((x: any) => x.id === ctr.shiftId);
        if (s) return s;
      }
    } catch { /* */ }
    return DEFAULT_SHIFT;
  };

  /** Preço de MO do contrato (priceItems) ou catálogo */
  const resolveContractLaborRate = (role?: string, serviceId?: string) => {
    try {
      const wo = workOrders.find((w) => w.id === workOrderId);
      const contracts = storage.getContracts?.() || [];
      const ctr = contracts.find(
        (c: any) =>
          c.number === (wo as any)?.contractNumber ||
          c.contractNumber === (wo as any)?.contractNumber ||
          c.id === (wo as any)?.contractId,
      );
      const items = (ctr?.priceItems || []) as any[];
      if (serviceId) {
        const bySrv = items.find((i) => i.serviceId === serviceId && i.isActive !== false);
        if (bySrv && Number(bySrv.unitPrice) > 0) return Number(bySrv.unitPrice);
      }
      if (role) {
        const rl = role.toLowerCase();
        const byDesc = items.find(
          (i) =>
            i.isActive !== false &&
            String(i.description || i.code || '')
              .toLowerCase()
              .includes(rl),
        );
        if (byDesc && Number(byDesc.unitPrice) > 0) return Number(byDesc.unitPrice);
      }
    } catch { /* */ }
    const srv =
      services.find((s) => s.id === serviceId) ||
      services.find((s) => {
        const n = `${s.title || ''} ${s.name || ''}`.toLowerCase();
        return role ? n.includes(role.toLowerCase()) : false;
      });
    return Number(srv?.defaultPrice ?? (srv as any)?.unitPrice ?? 0) || 0;
  };

  const activeShift = resolveContractShift(workOrderId);
  const activeShiftLabel = formatShiftLabel(activeShift);

  const importFromRdo = () => {
    if (!workOrderId) {
      alert('Selecione a Ordem de Serviço.');
      return;
    }
    const wo = workOrders.find((w) => w.id === workOrderId);
    const woNumber = String((wo as any)?.number || workOrderId);

    let pool: DailyReport[] = Array.isArray(dailyReports) ? [...dailyReports] : [];
    try {
      const fromStore = storage.getDailyReports?.() || [];
      for (const r of fromStore) {
        if (!pool.some((x) => x.id === r.id)) pool.push(r);
      }
    } catch {
      /* ignore */
    }

    const rdos = pool.filter((r) => {
      const rid = String(r.workOrderId || '');
      const rnum = String((r as any).workOrderNumber || '');
      return (
        rid === workOrderId ||
        rid === woNumber ||
        rnum === workOrderId ||
        rnum === woNumber
      );
    });

    if (!rdos.length) {
      alert('Nenhum RDO encontrado para esta OS. Verifique o vínculo da OS nos RDOs.');
      return;
    }

    let shift: ShiftSchedule | null = null;
    try {
      const shifts = storage.getShifts?.() || [];
      const contracts = storage.getContracts?.() || [];
      const ctr = contracts.find(
        (c: any) =>
          c.number === (wo as any)?.contractNumber ||
          c.contractNumber === (wo as any)?.contractNumber ||
          c.id === (wo as any)?.contractId,
      );
      if (ctr?.shiftId) shift = shifts.find((s: any) => s.id === ctr.shiftId) || null;
    } catch {
      /* ignore */
    }
    const shiftLike = shift || resolveContractShift(workOrderId) || DEFAULT_SHIFT;
    const ot = Number(shiftLike.overtimePercent) || 50;
    const we = Number(shiftLike.weekendPercent) || 100;
    const ho = Number(shiftLike.holidayPercent) || 100;

    type Agg = {
      role: string;
      date: string;
      serviceId?: string;
      normalHours: number;
      extraHours50: number;
      extraHours100: number;
      nightHours: number;
      names: string[];
    };
    const byKey: Record<string, Agg> = {};

    for (const rdo of rdos) {
      const team = Array.isArray(rdo.team) ? (rdo.team as any[]) : [];
      const date = String(rdo.date || '').slice(0, 10);
      for (const row of team) {
        const role = String(row.role || row.function || row.serviceName || 'Função').trim() || 'Função';
        const key = `${role.toLowerCase()}|${date}`;
        if (!byKey[key]) {
          byKey[key] = {
            role,
            date,
            serviceId: row.serviceId,
            normalHours: 0,
            extraHours50: 0,
            extraHours100: 0,
            nightHours: 0,
            names: [],
          };
        }
        const parsed = parseShiftTimes(String(row.shift || ''));
        const entry = row.entryTime || parsed.entryTime || shiftLike.entryTime;
        const exit = row.exitTime || parsed.exitTime || shiftLike.exitTime;
        const qty = Math.max(1, Number(row.quantity) || 1);
        const br = calcHoursFromShift({
          entryTime: entry,
          exitTime: exit,
          breakMinutes: shiftLike.breakMinutes ?? 60,
          date,
          isHoliday: !!row.isHoliday,
          shift: shiftLike,
        });
        byKey[key].normalHours += br.normalHours * qty;
        byKey[key].extraHours50 += br.extraHours50 * qty;
        byKey[key].extraHours100 += br.extraHours100 * qty;
        byKey[key].nightHours += (br.nightHours || 0) * qty;
        if (row.name) {
          const n = String(row.name).trim();
          if (n && !byKey[key].names.includes(n)) byKey[key].names.push(n);
        }
        if (Array.isArray(row.memberNames)) {
          for (const n of row.memberNames) {
            const nn = String(n || '').trim();
            if (nn && !byKey[key].names.includes(nn)) byKey[key].names.push(nn);
          }
        }
        if (row.serviceId) byKey[key].serviceId = row.serviceId;
      }
    }

    const next: TimeSheetItem[] = Object.values(byKey)
      .sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.role.localeCompare(b.role))
      .map((agg, i) => {
        const srv =
          services.find((s) => s.id === agg.serviceId) ||
          services.find((s) => {
            const n = `${s.title || ''} ${s.name || ''}`.toLowerCase();
            return (
              n.includes(agg.role.toLowerCase()) ||
              agg.role.toLowerCase().includes((s.title || s.name || '').toLowerCase())
            );
          });
        const rate = resolveContractLaborRate(agg.role, agg.serviceId || srv?.id) ||
          Number(srv?.defaultPrice ?? (srv as any)?.unitPrice ?? 0) || 0;
        const norm = Math.round(agg.normalHours * 100) / 100;
        const ex50 = Math.round(agg.extraHours50 * 100) / 100;
        const ex100 = Math.round(agg.extraHours100 * 100) / 100;
        const nightH = Math.round((agg as any).nightHours * 100) / 100 || 0;
        const totalHours = Math.round((norm + ex50 + ex100) * 100) / 100;
        const totalAmount = calcAmount({
          normalHours: norm,
          extraHours50: ex50,
          extraHours100: ex100,
          nightHours: nightH,
          hourlyRate: rate,
          overtimePercent: ot,
          weekendPercent: we,
          holidayPercent: ho,
          nightPercent: Number(shiftLike.nightPercent) || 20,
          isHoliday: ex100 > 0 && norm === 0,
        });
        const namesLabel =
          agg.names.length > 0
            ? agg.names.join(', ')
            : '';
        return {
          id: `tsh_rdo_${Date.now()}_${i}`,
          date: agg.date || periodStart,
          professionalName: namesLabel || agg.role,
          role: agg.role,
          function: agg.role,
          serviceId: agg.serviceId || srv?.id,
          startTime: shiftLike.entryTime || '07:30',
          endTime: shiftLike.exitTime || '17:30',
          breakMinutes: shiftLike.breakMinutes ?? 60,
          normalHours: norm,
          extraHours50: ex50,
          extraHours100: ex100,
          nightHours: nightH,
          hourlyRate: rate,
          overtimePercent: ot,
          weekendPercent: we,
          holidayPercent: ho,
          totalHours,
          totalAmount,
          taskDescription: `${agg.date || ''} · ${agg.names.length || 1} profissional(is)`,
        } as TimeSheetItem;
      });

    if (!next.length) {
      alert('Efetivo de campo vazio nos RDOs desta OS.');
      return;
    }
    setItems(next);
    setFormTab('horas');
    alert(`Importados ${next.length} apontamento(s) de ${rdos.length} RDO(s) vinculados à OS.`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const wo = workOrders.find((w) => w.id === workOrderId);

    const saved: TimeSheetReport = {
      id,
      workOrderId,
      workOrderNumber: (wo as any)?.number || workOrderId,
      workOrderTitle: wo?.title || 'Serviços Técnicos',
      clientId: wo?.clientId || '',
      clientName: wo?.clientName || 'Cliente',
      periodStart,
      periodEnd,
      title,
      items,
      totalNormalHours,
      totalExtra50Hours,
      totalExtra100Hours,
      totalHours,
      totalBilledAmount,
      status,
      notes,
      clientApproverName,
      clientApproverRole,
      requesterId: requesterId || undefined,
      clientApprovalSignature: clientApprovalSignature || undefined,
      contractorSignature: contractorSignature || undefined,
      createdAt: report?.createdAt || new Date().toISOString(),
    };

    onSave(saved);
  };

  return (
    <>
      <div className="sap-object-page w-full min-h-[calc(100vh-2.75rem)] bg-[#f5f6f7] flex flex-col flex flex-col">
        <div className="w-full flex flex-col flex-1 min-h-0">
          {/* Header */}
                <div className="bg-white border-b border-[#d9dde1] px-4 sm:px-6 py-2 shrink-0 sticky top-0 z-30">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-[#6a6d70] font-mono">{id} · {isEditing ? 'Alterar' : 'Incluir'}</p>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1d2d3e] tracking-tight">
              {isEditing ? 'Alterar Demonstrativo de Horas' : 'Novo Demonstrativo de Horas Trabalhadas (DHT)'}
            </h1>
            
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={onClose} className="text-sm font-semibold text-[#0064d9] hover:underline px-2 py-1">
              Voltar
            </button>
          </div>
        </div>
      </div>
<div className="sap-form-tabs bg-white border-b border-[#d9dde1] px-4 sm:px-6 flex gap-1 overflow-x-auto shrink-0 sticky top-[3.25rem] z-29">
        {([['geral', 'Dados gerais'],
          ['horas', 'Apontamentos']] as const).map(([tid, tlab]) => (
          <button
            key={tid}
            type="button"
            onClick={() => setFormTab(tid)}
            className={`px-3 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
              formTab === tid ? 'border-[#0070f2] text-[#0070f2]' : 'border-transparent text-[#6a6d70]'
            }`}
          >
            {tlab}
          </button>
        ))}
      </div>
<form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto p-2 sm:p-3 space-y-3">
          {formTab === 'geral' && (
            <div className="space-y-4">
            {/* Parameters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-medium text-neutral-300">Título / Objeto do Apontamento *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-medium text-neutral-300">Ordem de Serviço (OS) *</label>
                <select
                  value={workOrderId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setWorkOrderId(id);
                    const wo = workOrders.find((w) => w.id === id);
                    if (wo) {
                      setTitle((prev) => prev || `DHT — ${(wo.number || wo.id)} — ${wo.clientName || ''}`);
                    }
                  }}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                >
                  {workOrders.map((w) => (
                    <option key={w.id} value={w.id}>
                      {(w.number || w.id)} — {w.clientName || 'Cliente'}{w.title ? ` · ${w.title}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Início do Período</label>
                <input
                  type="date"
                  value={periodStart}
                  onChange={(e) => setPeriodStart(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs font-mono text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Término do Período</label>
                <input
                  type="date"
                  value={periodEnd}
                  onChange={(e) => setPeriodEnd(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs font-mono text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Status do Demonstrativo</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value="draft">Rascunho</option>
                  <option value="submitted">Enviado para Aprovação</option>
                  <option value="approved">Aprovado pelo Cliente</option>
                  <option value="invoiced">Faturado / Emitida NF</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Nome do Aprovador (Cliente)</label>
                <input
                  type="text"
                  value={clientApproverName}
                  onChange={(e) => setClientApproverName(e.target.value)}
                  placeholder="Ex: Eng. Marcelo Alcantara"
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>
            </div>
          )}
          {formTab === 'horas' && (
            <div className="space-y-4">

            {/* Timesheet Items Table */}
            <div className="space-y-3 border-t border-neutral-800 pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-200">Apontamento Individual de Horas</h3>
                  <p className="text-xs text-neutral-400">
                    Turno do contrato: {activeShiftLabel} · valores pela MO do contrato / catálogo
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={importFromRdo}
                    className="flex items-center gap-1 rounded-lg border border-sky-700 bg-sky-900/40 px-3 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-800/50"
                    title="Gera apontamentos a partir do Efetivo de Campo dos RDOs da OS"
                  >
                    Importar do RDO
                  </button>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="flex items-center gap-1 rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:bg-neutral-700 hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar Apontamento
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-800/60 text-neutral-400 border-b border-neutral-700">
                    <tr>
                      <th className="py-2.5 px-3 min-w-[14rem]">Profissional &amp; Cargo</th>
                      <th className="py-2.5 px-2 w-28">Data</th>
                      <th className="py-2.5 px-2 w-36 text-center">Hora Normal</th>
                      <th className="py-2.5 px-2 w-28 text-center">Extra Fim Semana e Feriados</th>
                      <th className="py-2.5 px-3 w-28 text-right">Total (R$)</th>
                      <th className="py-2.5 px-2 w-10 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/60">
                    {items.map((it, idx) => {
                      const rate = Number(it.hourlyRate) || resolveContractLaborRate(it.role, it.serviceId as string);
                      const otPct = Number(it.overtimePercent) || Number(activeShift.overtimePercent) || 50;
                      const nightPct = Number(it.nightPercent) || Number(activeShift.nightPercent) || 20;
                      const ex50 = Number(it.extraHours50) || 0;
                      const nightH = Number(it.nightHours) || 0;
                      const ex50Val = calcAmount({
                        normalHours: 0,
                        extraHours50: ex50,
                        extraHours100: 0,
                        hourlyRate: rate,
                        overtimePercent: otPct,
                      });
                      const nightVal = calcAmount({
                        normalHours: 0,
                        extraHours50: 0,
                        extraHours100: 0,
                        nightHours: nightH,
                        hourlyRate: rate,
                        nightPercent: nightPct,
                      });
                      return (
                      <tr key={it.id || idx} className="hover:bg-neutral-800/40 align-top">
                        <td className="py-2 px-3">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <input
                              type="text"
                              value={it.role || ''}
                              onChange={(e) => updateItem(idx, 'role', e.target.value)}
                              placeholder="Cargo / Função"
                              className="flex-1 min-w-[8rem] bg-transparent font-semibold text-neutral-100 border-b border-neutral-700 focus:outline-none focus:border-amber-500"
                            />
                            <span className="text-[11px] font-mono text-amber-400 whitespace-nowrap">
                              {formatCurrency(rate)}/h
                            </span>
                          </div>
                          <textarea
                            rows={2}
                            value={it.professionalName || ''}
                            onChange={(e) => updateItem(idx, 'professionalName', e.target.value)}
                            placeholder="João, José, Maria..."
                            className="w-full bg-transparent text-[11px] text-neutral-400 mt-1 focus:outline-none resize-y min-h-[2.5rem]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="date"
                            value={it.date || ''}
                            onChange={(e) => updateItem(idx, 'date', e.target.value)}
                            className="bg-neutral-800 border border-neutral-700 rounded px-1.5 py-1 text-xs font-mono text-neutral-200 w-full"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            value={it.normalHours ?? 0}
                            onChange={(e) => updateItem(idx, 'normalHours', parseFloat(e.target.value) || 0)}
                            className="w-16 bg-neutral-800 border border-neutral-700 rounded px-1 py-1 text-xs font-mono text-center text-neutral-200"
                          />
                          <p className="text-[10px] text-neutral-500 mt-0.5 font-mono">
                            {formatCurrency((Number(it.normalHours) || 0) * rate)}
                          </p>
                          {ex50 > 0 && (
                            <div className="mt-1 text-[10px] text-amber-300/90 leading-tight">
                              <div className="flex items-center justify-center gap-1">
                                <span>Extra H.N. ({otPct}%)</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.5"
                                  value={ex50}
                                  onChange={(e) => updateItem(idx, 'extraHours50', parseFloat(e.target.value) || 0)}
                                  className="w-12 bg-neutral-800 border border-neutral-700 rounded px-0.5 py-0.5 text-[10px] font-mono text-center text-amber-300"
                                />
                                h
                              </div>
                              <div className="font-mono">{formatCurrency(ex50Val)}</div>
                            </div>
                          )}
                          {nightH > 0 && (
                            <div className="mt-1 text-[10px] text-violet-300/90 leading-tight">
                              <div className="flex items-center justify-center gap-1">
                                <span>Ad. Not. ({nightPct}%)</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.5"
                                  value={nightH}
                                  onChange={(e) => updateItem(idx, 'nightHours', parseFloat(e.target.value) || 0)}
                                  className="w-12 bg-neutral-800 border border-neutral-700 rounded px-0.5 py-0.5 text-[10px] font-mono text-center text-violet-300"
                                />
                                h
                              </div>
                              <div className="font-mono">{formatCurrency(nightVal)}</div>
                            </div>
                          )}
                          {(ex50 === 0 && nightH === 0) && (
                            <div className="mt-1 flex flex-col gap-0.5 items-center">
                              <button
                                type="button"
                                className="text-[9px] text-amber-500/80 hover:underline"
                                onClick={() => updateItem(idx, 'extraHours50', 1)}
                              >
                                + Extra H.N.
                              </button>
                              <button
                                type="button"
                                className="text-[9px] text-violet-400/80 hover:underline"
                                onClick={() => updateItem(idx, 'nightHours', 1)}
                              >
                                + Ad. Noturno
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            value={it.extraHours100 ?? 0}
                            onChange={(e) => updateItem(idx, 'extraHours100', parseFloat(e.target.value) || 0)}
                            className="w-16 bg-neutral-800 border border-neutral-700 rounded px-1 py-1 text-xs font-mono text-center text-rose-300"
                          />
                          <p className="text-[10px] text-rose-300/80 mt-0.5 font-mono">
                            {formatCurrency(
                              calcAmount({
                                normalHours: 0,
                                extraHours50: 0,
                                extraHours100: Number(it.extraHours100) || 0,
                                hourlyRate: rate,
                                weekendPercent: Number(it.weekendPercent) || Number(activeShift.weekendPercent) || 100,
                                holidayPercent: Number(it.holidayPercent) || Number(activeShift.holidayPercent) || 100,
                                isHoliday: !!it.isHoliday,
                              }),
                            )}
                          </p>
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-sm text-emerald-400 whitespace-nowrap">
                          {formatCurrency(Number(it.totalAmount) || 0)}
                        </td>
                        <td className="py-2 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="p-1 text-neutral-500 hover:text-red-400"
                            title="Remover"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Summary Strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-xl border border-neutral-800 bg-neutral-800/40">
              <div>
                <span className="text-[10px] uppercase font-semibold text-neutral-400">Horas Normais</span>
                <p className="font-mono text-base font-bold text-neutral-200">{totalNormalHours}h</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-neutral-400">
                  Horas Extras ({Number(activeShift.overtimePercent) || 50}% / FS·Feriado {Number(activeShift.weekendPercent) || 100}%)
                </span>
                <p className="font-mono text-base font-bold text-amber-400">
                  {totalExtra50Hours + totalExtra100Hours}h ({totalExtra50Hours}h HE {Number(activeShift.overtimePercent) || 50}% + {totalExtra100Hours}h FS/Fer. {Number(activeShift.weekendPercent) || 100}%)
                </p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-neutral-400">Total H/H Trabalhado</span>
                <p className="font-mono text-base font-bold text-neutral-100">{totalHours}h</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-semibold text-neutral-400">Valor Faturável Total</span>
                <p className="font-mono text-xl font-bold text-emerald-400">{formatCurrency(totalBilledAmount)}</p>
              </div>
            </div>

            {/* Notes & Signatures */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-neutral-800 pt-5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Observações de Faturamento</label>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 p-3 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              {/* Signatures */}
              <div className="p-3 rounded-lg border border-neutral-800 bg-neutral-800/30 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-200">Emitente (Sua Empresa)</span>
                    <button
                      type="button"
                      onClick={() => setSignatureMode('contractor')}
                      className="text-[11px] text-amber-400 hover:underline flex items-center gap-1"
                    >
                      <PenTool className="h-3 w-3" />
                      {contractorSignature ? 'Refazer' : 'Assinar'}
                    </button>
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1">Líder Técnico / Gestor do Contrato</p>
                </div>
                {contractorSignature ? (
                  <div className="bg-white p-1 rounded my-1">
                    <img src={contractorSignature} alt="Assinatura Emitente" className="h-10 object-contain mx-auto" />
                  </div>
                ) : (
                  <p className="text-[10px] text-neutral-500 italic">Pendente</p>
                )}
              </div>

              <div className="p-3 rounded-lg border border-neutral-800 bg-neutral-800/30 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-200">Aprovação do Solicitante / Cliente</span>
                    <button
                      type="button"
                      onClick={() => setSignatureMode('client')}
                      className="text-[11px] text-amber-400 hover:underline flex items-center gap-1"
                    >
                      <PenTool className="h-3 w-3" />
                      {clientApprovalSignature ? 'Refazer' : 'Assinar'}
                    </button>
                  </div>
                  {(() => {
                    const wo = workOrders.find((w) => w.id === workOrderId);
                    const cl = storage.getClients().find((c) => c.id === wo?.clientId);
                    if (cl?.requesters && cl.requesters.length > 0) {
                      return (
                        <select
                          value={requesterId}
                          onChange={(e) => {
                            const rId = e.target.value;
                            setRequesterId(rId);
                            const r = cl.requesters?.find((item) => item.id === rId);
                            if (r) {
                              setClientApproverName(r.name);
                              setClientApproverRole(r.role);
                            }
                          }}
                          className="w-full mt-2 rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-200 cursor-pointer"
                        >
                          <option value="">Selecionar Solicitante Cadastrado...</option>
                          {cl.requesters.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name} — {r.role} {r.department ? `(${r.department})` : ''}
                            </option>
                          ))}
                        </select>
                      );
                    }
                    return null;
                  })()}
                  <input
                    type="text"
                    value={clientApproverName}
                    onChange={(e) => setClientApproverName(e.target.value)}
                    placeholder="Nome do solicitante / fiscal"
                    className="w-full mt-1.5 rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-200"
                  />
                </div>
                {clientApprovalSignature ? (
                  <div className="bg-white p-1 rounded my-1">
                    <img src={clientApprovalSignature} alt="Assinatura Aprovador" className="h-10 object-contain mx-auto" />
                  </div>
                ) : (
                  <p className="text-[10px] text-neutral-500 italic">Pendente</p>
                )}
              </div>
            </div>

            </div>
          )}

            {/* Actions — sempre visível */}
            </div>
          <div className="sap-form-footer">
              <button type="button" onClick={onClose} className="sap-btn-cancel">Cancelar</button>
              <button type="submit" className="sap-btn-save">Salvar</button>
            </div>
          </form>
        </div>
      </div>

      {signatureMode && (
        <SignaturePad
          title={
            signatureMode === 'contractor'
              ? 'Assinatura do Emitente (Contratada)'
              : 'Assinatura de Aprovação de Horas (Cliente)'
          }
          subtitle="Desenhe a assinatura com o dedo ou mouse no campo abaixo"
          onSave={(dataUrl) => {
            if (signatureMode === 'contractor') setContractorSignature(dataUrl);
            else setClientApprovalSignature(dataUrl);
            setSignatureMode(null);
          }}
          onCancel={() => setSignatureMode(null)}
        />
      )}
    </>
  );
};
