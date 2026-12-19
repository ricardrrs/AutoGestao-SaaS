import React, { useState, useRef, useEffect, useMemo } from 'react';
import { DailyReport, DailyReportPhoto, ServiceItem, TeamLaborCount, TeamMember, WorkOrder } from '../types';
import { storage } from '../services/storage';
import { DEFAULT_SHIFT, formatShiftLabel } from '../utils/shiftCalc';
import { X, Plus, Trash2, Camera, Upload, PenTool, CheckCircle2 } from 'lucide-react';
import { SignaturePad } from './SignaturePad';

interface DailyReportModalProps {
  report?: DailyReport | null;
  workOrders: WorkOrder[];
  services?: ServiceItem[];
  teamMembers?: TeamMember[];
  onClose: () => void;
  onSave: (report: DailyReport) => void;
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

export const DailyReportModal: React.FC<DailyReportModalProps> = ({
  report,
  workOrders,
  services = [],
  teamMembers = [],
  onClose,
  onSave,
}) => {
  const [formTab, setFormTab] = useState('geral');
  const isEditing = !!report;
  const currentYear = new Date().getFullYear();

  const [id] = useState(
    report?.id || `RDO-${currentYear}-${String(storage.getDailyReports().length + 1).padStart(3, '0')}`
  );
  const [workOrderId, setWorkOrderId] = useState(report?.workOrderId || workOrders[0]?.id || '');
  const [date, setDate] = useState(report?.date || new Date().toISOString().split('T')[0]);
  const [reportNumber, setReportNumber] = useState(report?.reportNumber || storage.getDailyReports().length + 1);

  const [weatherMorning, setWeatherMorning] = useState<'claro' | 'nublado' | 'chuvoso'>(
    report?.weatherMorning || 'claro'
  );
  const [weatherAfternoon, setWeatherAfternoon] = useState<'claro' | 'nublado' | 'chuvoso'>(
    report?.weatherAfternoon || 'claro'
  );
  const [siteCondition, setSiteCondition] = useState<'praticavel' | 'impraticavel' | 'parcial'>(
    report?.siteCondition || 'praticavel'
  );

  const laborServices = services.filter(isLaborService);
  const activeMembers = useMemo(
    () => teamMembers.filter((m) => m.isActive !== false),
    [teamMembers],
  );

  const normalizeTeam = (rows: any[] | undefined): TeamLaborCount[] => {
    if (!Array.isArray(rows) || rows.length === 0) return [];
    return rows.map((r, i) => ({
      id: r.id || `tm_${i + 1}`,
      memberId: r.memberId || (r.memberIds && r.memberIds[0]) || '',
      registration: r.registration || r.matricula || '',
      name: r.name || (r.memberNames && r.memberNames[0]) || '',
      role: r.role || r.function || '',
      function: r.function || r.role || '',
      shift: r.shift || 'Integral (07:30 - 17:30)',
      quantity: r.quantity ?? 1,
      serviceId: r.serviceId,
      serviceName: r.serviceName,
      unit: r.unit || 'hh',
      memberIds: r.memberIds || (r.memberId ? [r.memberId] : []),
      memberNames: r.memberNames || (r.name ? [r.name] : []),
    }));
  };

  const [team, setTeam] = useState<TeamLaborCount[]>(() => normalizeTeam(Array.isArray(report?.team) ? (report?.team as any[]) : []));

  const [equipmentList, setEquipmentList] = useState<string[]>(
    report?.equipmentUsed || [
      'Andaime tubular montado e travado',
      'Viradeira e calandra de chapas manual',
      'Ferramentas pneumáticas e furadeiras a bateria',
    ]
  );
  const [newEquipText, setNewEquipText] = useState('');

  const [activitiesPerformed, setActivitiesPerformed] = useState(
    report?.activitiesPerformed ||
      'Execução dos serviços técnicos conforme escopo planejado. Inspeção das tubulações e liberação de área.'
  );

  const [delaysOrBlockers, setDelaysOrBlockers] = useState(
    report?.delaysOrBlockers || 'Nenhum impedimento operacional no período.'
  );

  const [safetyDDS, setSafetyDDS] = useState(
    report?.safetyDDS ||
      'Tema: "Atenção a trabalho a quente e uso obrigatório de EPIs completos (óculos, luvas de vaqueta e cinto)".'
  );

  const [photos, setPhotos] = useState<DailyReportPhoto[]>(report?.photos || []);
  const [contractorName, setContractorName] = useState(
    report?.contractorName || ''
  );
  const [contractorSignature, setContractorSignature] = useState(report?.contractorSignature || '');
  const [clientInspectorName, setClientInspectorName] = useState(
    report?.clientInspectorName || ''
  );
  const [requesterId, setRequesterId] = useState(report?.requesterId || '');
  const [requesterRole, setRequesterRole] = useState(report?.requesterRole || '');
  const [clientSignature, setClientSignature] = useState(report?.clientSignature || '');
  const [signatureMode, setSignatureMode] = useState<'contractor' | 'client' | null>(null);

  // Preenche responsável / solicitante a partir da OS (ou proposta vinculada)
  useEffect(() => {
    if (!workOrderId) return;
    const wo = workOrders.find((w) => w.id === workOrderId || w.number === workOrderId);
    if (!wo) return;
    if (!report) {
      if (wo.technician) setContractorName(wo.technician);
      if (wo.requesterName) setClientInspectorName(wo.requesterName);
      if (wo.requesterId) setRequesterId(wo.requesterId);
      if (wo.requesterRole) setRequesterRole(wo.requesterRole);
    } else {
      // edição: só preenche se ainda vazios
      setContractorName((prev) => prev || wo.technician || '');
      setClientInspectorName((prev) => prev || wo.requesterName || '');
      setRequesterId((prev) => prev || wo.requesterId || '');
      setRequesterRole((prev) => prev || wo.requesterRole || '');
    }
  }, [workOrderId, workOrders]); // eslint-disable-line react-hooks/exhaustive-deps

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  
  const resolveContractShift = (woId: string) => {
    try {
      const wo = workOrders.find((w) => w.id === woId || w.number === woId);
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

  const contractShiftLabel = (() => {
    if (!workOrderId) return formatShiftLabel(DEFAULT_SHIFT);
    return formatShiftLabel(resolveContractShift(workOrderId));
  })();

  const handleAddTeamRow = () => {
    setTeam([
      ...team,
      {
        id: `tm_${Date.now()}`,
        memberId: '',
        registration: '',
        name: '',
        role: '',
        function: '',
        shift: formatShiftLabel(resolveContractShift(workOrderId)),
        quantity: 1,
        memberIds: [],
        memberNames: [],
      },
    ]);
  };

  const applyMemberToRow = (index: number, memberId: string) => {
    const m = activeMembers.find((x) => x.id === memberId);
    const list = [...team];
    if (!m) {
      list[index] = {
        ...list[index],
        memberId: '',
        registration: '',
        name: '',
        role: list[index].role,
        function: list[index].function,
        memberIds: [],
        memberNames: [],
      };
    } else {
      const role = m.role || m.function || '';
      const reg = m.registration || m.matricula || m.code || '';
      list[index] = {
        ...list[index],
        memberId: m.id,
        registration: reg,
        name: m.name,
        role,
        function: role,
        shift: list[index].shift || m.shift || formatShiftLabel(resolveContractShift(workOrderId)),
        quantity: 1,
        memberIds: [m.id],
        memberNames: [m.name],
      };
    }
    setTeam(list);
  };


  const updateTeamRow = (index: number, field: keyof TeamLaborCount, val: any) => {
    const list = [...team];
    list[index] = { ...list[index], [field]: val };
    setTeam(list);
  };

  const removeTeamRow = (index: number) => {
    setTeam(team.filter((_, i) => i !== index));
  };

  const handleAddEquipment = () => {
    if (!newEquipText.trim()) return;
    setEquipmentList([...equipmentList, newEquipText.trim()]);
    setNewEquipText('');
  };

  const removeEquipment = (idx: number) => {
    setEquipmentList(equipmentList.filter((_, i) => i !== idx));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const url = event.target?.result as string;
        setPhotos((prev) => [
          ...prev,
          {
            id: `ph_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            url,
            caption: `Registro fotográfico de execução - ${file.name.replace(/\.[^/.]+$/, '')}`,
            stage: 'during',
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const updatePhoto = (id: string, field: 'caption' | 'stage', val: any) => {
    setPhotos(photos.map((p) => (p.id === id ? { ...p, [field]: val } : p)));
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const replacePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const [replacingPhotoId, setReplacingPhotoId] = useState<string | null>(null);

  const startReplacePhoto = (id: string) => {
    setReplacingPhotoId(id);
    // defer click to next tick so ref is ready
    setTimeout(() => replacePhotoInputRef.current?.click(), 0);
  };

  const handleReplacePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = replacingPhotoId;
    e.target.value = '';
    setReplacingPhotoId(null);
    if (!file || !targetId) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const url = event.target?.result as string;
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === targetId
            ? {
                ...p,
                url,
                caption: p.caption || `Registro fotográfico - ${file.name.replace(/\.[^/.]+$/, '')}`,
              }
            : p
        )
      );
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const wo = workOrders.find((w) => w.id === workOrderId);

    const saved: DailyReport = {
      id,
      workOrderId,
      workOrderNumber: (() => {
        const wo = workOrders.find((w) => w.id === workOrderId);
        const n = (wo?.number || '').trim();
        const isInternal = (s: string) =>
          /^os_[a-z0-9]+(_[a-z0-9]+)+$/i.test(s) || /^os_[a-z0-9]{8,}$/i.test(s);
        if (n && !isInternal(n)) return n;
        if (n && n !== wo?.id) return n;
        return n || wo?.id || workOrderId;
      })(),
      workOrderTitle: wo?.title || 'Serviços de Manutenção e Isolamento',
      clientId: wo?.clientId || '',
      clientName: wo?.clientName || 'Cliente',
      date,
      reportNumber: Number(reportNumber) || 1,
      weatherMorning,
      weatherAfternoon,
      siteCondition,
      team,
      equipmentUsed: equipmentList,
      activitiesPerformed,
      delaysOrBlockers,
      safetyDDS,
      photos,
      contractorName,
      contractorSignature: contractorSignature || undefined,
      clientInspectorName,
      requesterId: requesterId || undefined,
      requesterRole: requesterRole || undefined,
      clientSignature: clientSignature || undefined,
      status: clientSignature && contractorSignature ? 'signed' : 'draft',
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
              {isEditing ? 'Alterar Relatório Diário de Obra' : 'Novo Relatório Diário de Obra (RDO)'}
            </h1>
            {date ? <p className="text-sm text-[#6a6d70] mt-0.5">{date}</p> : null}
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
          ['equipe', 'Equipe e fotos']] as const).map(([tid, tlab]) => (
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
            {/* General Info */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-medium text-neutral-300">Ordem de Serviço (OS) Vinculada *</label>
                <select
                  value={workOrderId}
                  onChange={(e) => setWorkOrderId(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                >
                  {workOrders.map((w) => (
                    <option key={w.id} value={w.id}>
                      {(w.number && !String(w.number).startsWith('os_') ? w.number : w.id)} — {w.clientName || 'Cliente'} {w.title ? `(${w.title})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Data da Atividade *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs font-mono text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Nº do Relatório (Sequencial)</label>
                <input
                  type="number"
                  min="1"
                  value={reportNumber}
                  onChange={(e) => setReportNumber(parseInt(e.target.value) || 1)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs font-mono text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              {/* Climate conditions */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Clima (Manhã)</label>
                <select
                  value={weatherMorning}
                  onChange={(e) => setWeatherMorning(e.target.value as any)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value="claro">Sol / Céu Claro</option>
                  <option value="nublado">Nublado</option>
                  <option value="chuvoso">Chuva</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Clima (Tarde)</label>
                <select
                  value={weatherAfternoon}
                  onChange={(e) => setWeatherAfternoon(e.target.value as any)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value="claro">Sol / Céu Claro</option>
                  <option value="nublado">Nublado</option>
                  <option value="chuvoso">Chuva</option>
                </select>
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-medium text-neutral-300">Condições de Trabalho no Canteiro</label>
                <select
                  value={siteCondition}
                  onChange={(e) => setSiteCondition(e.target.value as any)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value="praticavel">Praticável (Operação Normal)</option>
                  <option value="parcial">Parcialmente Praticável (Restrições)</option>
                  <option value="impraticavel">Impraticável (Chuva / Parada de Fábrica)</option>
                </select>
              </div>
            </div>
            </div>
          )}
          {formTab === 'equipe' && (
            <div className="space-y-4">

            {/* Team / Labor Breakdown */}
            <div className="space-y-3 border-t border-neutral-800 pt-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-200">Efetivo de Campo e Mão de Obra</h3>
                  <p className="text-xs text-neutral-400">
                    Selecione funcionários da tabela Equipe — turno do contrato: {contractShiftLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddTeamRow}
                  className="flex items-center gap-1 rounded-lg border border-neutral-700 bg-neutral-800 px-2.5 py-1.5 text-xs font-medium text-neutral-300 hover:bg-neutral-700 hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar participante
                </button>
              </div>

              {activeMembers.length === 0 && (
                <p className="text-[11px] text-amber-400/90 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                  Nenhum funcionário cadastrado. Cadastre em <strong>Funcionários / Equipe</strong> para selecionar aqui.
                </p>
              )}

              <div className="overflow-x-auto rounded-lg border border-neutral-800">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-neutral-900/80 text-[10px] uppercase tracking-wide text-neutral-500 text-left">
                      <th className="px-2 py-2 font-semibold">Funcionário</th>
                      <th className="px-2 py-2 font-semibold w-28">Matrícula</th>
                      <th className="px-2 py-2 font-semibold">Função</th>
                      <th className="px-2 py-2 font-semibold w-44">Turno</th>
                      <th className="px-2 py-1.5 text-center">Feriado</th>
                      <th className="px-2 py-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {team.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-4 text-center text-neutral-500">
                          Nenhum participante. Clique em &quot;Adicionar participante&quot;.
                        </td>
                      </tr>
                    )}
                    {team.map((row, idx) => (
                      <tr key={row.id || idx} className="border-t border-neutral-800/80">
                        <td className="px-2 py-1.5">
                          <select
                            value={row.memberId || ''}
                            onChange={(e) => applyMemberToRow(idx, e.target.value)}
                            className="w-full min-w-[140px] rounded-lg border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                          >
                            <option value="">Selecionar funcionário…</option>
                            {activeMembers.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name}
                                {(m.registration || m.matricula || m.code) ? ` (${m.registration || m.matricula || m.code})` : ''}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            value={row.registration || ''}
                            onChange={(e) => updateTeamRow(idx, 'registration', e.target.value)}
                            placeholder="Matrícula"
                            className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-xs font-mono text-neutral-200"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            value={row.role || row.function || ''}
                            onChange={(e) => {
                              const list = [...team];
                              list[idx] = { ...list[idx], role: e.target.value, function: e.target.value };
                              setTeam(list);
                            }}
                            placeholder="Função"
                            className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-xs text-neutral-200"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            value={row.shift || ''}
                            onChange={(e) => updateTeamRow(idx, 'shift', e.target.value)}
                            placeholder={contractShiftLabel || '07:30 - 17:30'}
                            title="Horário do turno do contrato — editável se a jornada for diferente"
                            className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-xs text-neutral-300"
                          />
                        </td>
                        <td className="px-2 py-1.5 text-center">
                          <input
                            type="checkbox"
                            checked={!!row.isHoliday}
                            onChange={(e) => updateTeamRow(idx, 'isHoliday', e.target.checked)}
                            title="Dia feriado — aplica % extra de feriado"
                            className="h-4 w-4 rounded border-neutral-600"
                          />
                        </td>
                        <td className="px-2 py-1.5 text-center">
                          <button
                            type="button"
                            onClick={() => removeTeamRow(idx)}
                            className="p-1 text-neutral-500 hover:text-red-400"
                            title="Remover"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-neutral-500">
                {team.filter((r) => r.memberId || r.name).length} participante(s) no efetivo
              </p>
            </div>

            <div className="space-y-3 border-t border-neutral-800 pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-200">Equipamentos e Ferramental em Uso</h3>
                  <p className="text-xs text-neutral-400">Maquinários, andaimes e instrumentos calibrados</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {equipmentList.map((eq, i) => (
                  <span
                    key={i}
                    className="flex items-center gap-1.5 bg-neutral-800 text-neutral-200 text-xs px-3 py-1.5 rounded-lg border border-neutral-700"
                  >
                    <span>{eq}</span>
                    <button
                      type="button"
                      onClick={() => removeEquipment(i)}
                      className="text-neutral-400 hover:text-red-400"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newEquipText}
                  onChange={(e) => setNewEquipText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddEquipment();
                    }
                  }}
                  placeholder="Novo equipamento (ex: Gerador portátil, guincho, torquímetro)..."
                  className="flex-1 rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs text-neutral-200 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={handleAddEquipment}
                  className="rounded-lg bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-700 border border-neutral-700"
                >
                  Adicionar
                </button>
              </div>
            </div>

            {/* Activities & Safety DDS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-neutral-800 pt-5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">
                  Descrição das Atividades Executadas no Dia *
                </label>
                <textarea
                  rows={4}
                  required
                  value={activitiesPerformed}
                  onChange={(e) => setActivitiesPerformed(e.target.value)}
                  placeholder="Detalhamento técnico das tarefas cumpridas pela equipe..."
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 p-3 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">
                  Ocorrências, Paralisações ou Interferências
                </label>
                <textarea
                  rows={4}
                  value={delaysOrBlockers}
                  onChange={(e) => setDelaysOrBlockers(e.target.value)}
                  placeholder="Falta de energia, atraso na liberação de área, interferência com terceiros..."
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 p-3 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-medium text-neutral-300">
                  Segurança do Trabalho, Diálogo Diário (DDS) e Meio Ambiente
                </label>
                <input
                  type="text"
                  value={safetyDDS}
                  onChange={(e) => setSafetyDDS(e.target.value)}
                  placeholder="Tema do DDS matinal, permissões especiais de trabalho (PTA, espaço confinado)..."
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            {/* PHOTO GALLERY SECTION WITH LOCAL UPLOAD / CAMERA */}
            <div className="space-y-4 border-t border-neutral-800 pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-200 flex items-center gap-2">
                    <Camera className="h-4 w-4 text-amber-400" />
                    Registro Fotográfico do Serviço ({photos.length} fotos)
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Inclua fotos de Antes, Durante e Depois para comprovação e fiscalização
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-amber-400 transition-colors"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Adicionar Fotos / Câmera
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <input
                    ref={replacePhotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleReplacePhoto}
                    className="hidden"
                  />
                </div>
              </div>

              {photos.length === 0 ? (
                <div className="p-8 border-2 border-dashed border-neutral-800 rounded-xl text-center space-y-2">
                  <Camera className="h-8 w-8 text-neutral-600 mx-auto" />
                  <p className="text-xs text-neutral-400">
                    Nenhuma foto anexada a este relatório. Clique no botão acima para carregar do dispositivo ou tirar fotos em campo.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {photos.map((ph) => (
                    <div
                      key={ph.id}
                      className="rounded-lg border border-neutral-800 bg-neutral-800/40 p-3 space-y-2"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden rounded bg-black flex items-center justify-center">
                        <img
                          src={ph.url}
                          alt={ph.caption}
                          className="max-h-full max-w-full w-auto h-auto object-contain"
                        />
                        <div className="absolute top-2 right-2 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startReplacePhoto(ph.id)}
                            title="Substituir foto"
                            className="rounded bg-black/70 p-1 text-neutral-300 hover:text-amber-400 transition-colors"
                          >
                            <Upload className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removePhoto(ph.id)}
                            title="Excluir foto"
                            className="rounded bg-black/70 p-1 text-neutral-300 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-neutral-400">Fase:</span>
                        <select
                          value={ph.stage}
                          onChange={(e) => updatePhoto(ph.id, 'stage', e.target.value)}
                          className="bg-neutral-800 border border-neutral-700 rounded px-2 py-0.5 text-[11px] text-neutral-200"
                        >
                          <option value="before">Antes do Serviço</option>
                          <option value="during">Durante a Execução</option>
                          <option value="after">Depois / Concluído</option>
                        </select>
                      </div>

                      <div>
                        <input
                          type="text"
                          value={ph.caption}
                          onChange={(e) => updatePhoto(ph.id, 'caption', e.target.value)}
                          placeholder="Legenda da foto..."
                          className="w-full bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-xs text-neutral-200 placeholder-neutral-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-neutral-800 pt-5">
              <div className="p-3 rounded-lg border border-neutral-800 bg-neutral-800/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-200">
                    Responsável da Contratada (Sua Empresa)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSignatureMode('contractor')}
                    className="flex items-center gap-1 text-[11px] text-amber-400 hover:underline"
                  >
                    <PenTool className="h-3 w-3" />
                    {contractorSignature ? 'Refazer' : 'Assinar na Tela'}
                  </button>
                </div>
                <input
                  type="text"
                  value={contractorName}
                  onChange={(e) => setContractorName(e.target.value)}
                  placeholder="Nome do encarregado/engenheiro"
                  className="w-full rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-200"
                />
                {contractorSignature ? (
                  <div className="bg-white p-1 rounded">
                    <img src={contractorSignature} alt="Assinatura Contratada" className="h-10 object-contain mx-auto" />
                  </div>
                ) : (
                  <p className="text-[10px] text-neutral-500 italic">Assinatura pendente</p>
                )}
              </div>

              <div className="p-3 rounded-lg border border-neutral-800 bg-neutral-800/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-200">
                    Solicitante / Fiscal do Cliente
                  </span>
                  <button
                    type="button"
                    onClick={() => setSignatureMode('client')}
                    className="flex items-center gap-1 text-[11px] text-amber-400 hover:underline"
                  >
                    <PenTool className="h-3 w-3" />
                    {clientSignature ? 'Refazer' : 'Assinar na Tela'}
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
                          const reqId = e.target.value;
                          setRequesterId(reqId);
                          const req = cl.requesters?.find((r) => r.id === reqId);
                          if (req) {
                            setClientInspectorName(req.name);
                            setRequesterRole(req.role);
                          }
                        }}
                        className="w-full rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-200 cursor-pointer"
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
                  value={clientInspectorName}
                  onChange={(e) => setClientInspectorName(e.target.value)}
                  placeholder="Nome do fiscal/supervisor do cliente"
                  className="w-full rounded border border-neutral-700 bg-neutral-800 px-2 py-1 text-xs text-neutral-200"
                />
                {clientSignature ? (
                  <div className="bg-white p-1 rounded">
                    <img src={clientSignature} alt="Assinatura Fiscal" className="h-10 object-contain mx-auto" />
                  </div>
                ) : (
                  <p className="text-[10px] text-neutral-500 italic">Assinatura pendente</p>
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
              ? 'Assinatura do Responsável da Contratada'
              : 'Assinatura da Fiscalização do Cliente'
          }
          subtitle="Desenhe a assinatura com o dedo ou mouse no campo abaixo"
          onSave={(dataUrl) => {
            if (signatureMode === 'contractor') setContractorSignature(dataUrl);
            else setClientSignature(dataUrl);
            setSignatureMode(null);
          }}
          onCancel={() => setSignatureMode(null)}
        />
      )}
    </>
  );
};
