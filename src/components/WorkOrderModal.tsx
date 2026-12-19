import React, { useState, useEffect } from 'react';
import { Client, EquipmentTag, LineItem, OSPriority, OSStatus, PaymentStatus, Quote, ServiceItem, SystemUser, WorkOrder } from '../types';
import { storage } from '../services/storage';
import { formatCurrency, lineCalcTotal, lineCalcQty } from '../utils/formatters';
import { X, Plus, Trash2, CheckCircle2, Circle, PenTool } from 'lucide-react';
import { SignaturePad } from './SignaturePad';

interface WorkOrderModalProps {
  order?: WorkOrder | null;
  clients: Client[];
  services: ServiceItem[];
  equipmentTags?: EquipmentTag[];
  users?: SystemUser[];
  quotes?: Quote[];
  onClose: () => void;
  onSave: (order: WorkOrder) => void;
}

export const WorkOrderModal: React.FC<WorkOrderModalProps> = ({
  order,
  clients,
  services,
  equipmentTags = [],
  users = [],
  quotes = [],
  onClose,
  onSave,
}) => {
  const [formTab, setFormTab] = useState('geral');
  const isEditing = !!order;
  const currentYear = new Date().getFullYear();

  const defaultOsNumber = order?.number || order?.id || `OS-${currentYear}-${String(storage.getWorkOrders().length + 1).padStart(3, '0')}`;
  const [id, setId] = useState(order?.id || defaultOsNumber);
  const [number, setNumber] = useState(defaultOsNumber);
  const [quoteId, setQuoteId] = useState(order?.quoteId || '');
  const [contractNumber, setContractNumber] = useState(order?.contractNumber || '');
  const [projectName, setProjectName] = useState(order?.projectName || '');
  const [projectCode, setProjectCode] = useState(order?.projectCode || order?.wbsCode || '');
  const [purchaseOrderNumber, setPurchaseOrderNumber] = useState(order?.purchaseOrderNumber || '');
  const [companyId, setCompanyId] = useState(order?.companyId || '');
  const [clientId, setClientId] = useState(order?.clientId || clients[0]?.id || '');
  const initialClient = clients.find((c) => c.id === (order?.clientId || clients[0]?.id));
  const initialDefaultReq = initialClient?.requesters?.find((r) => r.isDefault) || initialClient?.requesters?.[0];
  const [requesterId, setRequesterId] = useState(order?.requesterId || initialDefaultReq?.id || '');
  const [requesterName, setRequesterName] = useState(order?.requesterName || initialDefaultReq?.name || initialClient?.contactPerson || '');
  const [requesterRole, setRequesterRole] = useState(order?.requesterRole || initialDefaultReq?.role || initialClient?.contactRole || 'Supervisor');
  const [requesterPhone, setRequesterPhone] = useState(order?.requesterPhone || initialDefaultReq?.phone || initialClient?.phone || '');

  const [title, setTitle] = useState(order?.title || '');
  const resolveTechnicianFromClient = (cli?: Client | null) => {
    if (!cli?.assignedUserId) return '';
    const u = users.find((x) => x.id === cli.assignedUserId);
    return u?.name || '';
  };
  const [technician, setTechnician] = useState(
    order?.technician ||
      resolveTechnicianFromClient(initialClient) ||
      storage.getCurrentUser()?.name ||
      '',
  );
  const [priority, setPriority] = useState<OSPriority>(order?.priority || 'medium');
  const [status, setStatus] = useState<OSStatus>(order?.status || 'pending');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(order?.paymentStatus || 'unpaid');
  const [startDate, setStartDate] = useState(order?.startDate || new Date().toISOString().split('T')[0]);
  const [expectedEndDate, setExpectedEndDate] = useState(
    order?.expectedEndDate || new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0]
  );
  const [completionDate, setCompletionDate] = useState(order?.completionDate || '');
  const [location, setLocation] = useState(order?.location || '');
  const [serviceNotes, setServiceNotes] = useState(order?.serviceNotes || '');

  const [items, setItems] = useState<LineItem[]>(
    order?.items || [
      {
        id: `item_${Date.now()}`,
        description: 'Mão de obra técnica de isolamento e montagem mecânica',
        quantity: 1,
        unit: 'serviço',
        unitPrice: 1200,
        unitCost: 450,
        total: 1200,
      },
    ]
  );

  const [materials, setMaterials] = useState<LineItem[]>(order?.materials || []);

  const [checklist, setChecklist] = useState(
    order?.checklist || [
      { id: 'c1', task: 'Vistoria preliminar e avaliação dos riscos no local', completed: false },
      { id: 'c2', task: 'Separação de ferramentas, EPIs e insumos', completed: false },
      { id: 'c3', task: 'Execução e testes operacionais dos serviços', completed: false },
      { id: 'c4', task: 'Limpeza geral e recolhimento de sobras e resíduos', completed: false },
      { id: 'c5', task: 'Validação e entrega técnica com o responsável', completed: false },
    ]
  );
  const [newTaskText, setNewTaskText] = useState('');

  // Digital Signatures
  const [clientSignature, setClientSignature] = useState(order?.clientSignature || '');
  const [technicianSignature, setTechnicianSignature] = useState(order?.technicianSignature || '');
  const [signatureMode, setSignatureMode] = useState<'client' | 'tech' | null>(null);

  // Calculations
  const totalPrice =
    items.reduce((acc, i) => acc + (Number(i.total) || 0), 0) +
    materials.reduce((acc, m) => acc + (Number(m.total) || 0), 0);

  const totalCost =
    items.reduce((acc, i) => acc + (Number(i.quantity) || 0) * (Number(i.unitCost) || 0), 0) +
    materials.reduce((acc, m) => acc + (Number(m.quantity) || 0) * (Number(m.unitCost) || 0), 0);

  

  const applyQuoteData = (q: Quote) => {
    if (!q) return;
    setQuoteId(q.id);
    setClientId(q.clientId || clientId);
    setTitle(q.title || q.projectName || title || `OS a partir de ${q.number || q.id}`);
    setContractNumber(q.contractNumber || '');
    setProjectName(q.projectName || '');
    setProjectCode(q.projectCode || q.wbsCode || '');
    setPurchaseOrderNumber(q.purchaseOrderNumber || '');
    setCompanyId(q.companyId || '');
    setServiceNotes(q.notes || serviceNotes || '');
    setRequesterId(q.requesterId || '');
    setRequesterName(q.requesterName || '');
    setRequesterRole(q.requesterRole || 'Solicitante');
    setRequesterPhone(q.requesterPhone || '');

    const cli = clients.find((c) => c.id === q.clientId);
    if (cli) {
      if (!location) setLocation(cli.address || location || '');
      const techName = resolveTechnicianFromClient(cli);
      if (techName) setTechnician(techName);
      if (!q.requesterName) {
        const def = cli.requesters?.find((r) => r.isDefault) || cli.requesters?.[0];
        if (def) {
          setRequesterId(def.id);
          setRequesterName(def.name || '');
          setRequesterRole(def.role || 'Solicitante');
          setRequesterPhone(def.phone || '');
        } else if (cli.contactPerson) {
          setRequesterName(cli.contactPerson);
        }
      }
    }

    const mappedItems = Array.isArray(q.items)
      ? q.items.map((it: any, idx: number) => ({
          ...it,
          id: it.id || `os_it_${Date.now()}_${idx}`,
        }))
      : [];
    const mappedMats = Array.isArray(q.materials)
      ? q.materials.map((it: any, idx: number) => ({
          ...it,
          id: it.id || `os_mat_${Date.now()}_${idx}`,
        }))
      : [];
    if (mappedItems.length) setItems(mappedItems);
    setMaterials(mappedMats);

    const execDays = Number(q.executionDays) || 15;
    const end = new Date();
    end.setDate(end.getDate() + execDays);
    setExpectedEndDate(end.toISOString().slice(0, 10));
  };

  const handleQuoteChange = (qid: string) => {
    setQuoteId(qid);
    if (!qid) return;
    const q = quotes.find((x) => x.id === qid);
    if (q) applyQuoteData(q);
  };

  const catalogMaterials = services.filter((s) => {
    if (s.itemType === 'material') return true;
    if (s.itemType === 'service' || s.itemType === 'labor') return false;
    const c = (s.category || '').toLowerCase();
    return c.includes('material') || c.includes('insumo') || c.includes('peça') || c.includes('peca');
  });
  const bindCatalogMaterial = (matId: string) => {
    const m = services.find((s) => s.id === matId);
    if (!m) return;
    const price = Number(m.defaultPrice ?? m.unitPrice ?? 0) || 0;
    const cost = Number(m.estimatedCost ?? m.costPrice ?? 0) || 0;
    setMaterials((prev) => [
      ...prev,
      {
        id: `mat_${Date.now()}`,
        description: (m.title || m.name || 'Material').trim(),
        quantity: 1,
        unit: m.unit || 'un',
        unitPrice: price,
        unitCost: cost,
        total: price,
        serviceId: m.id,
      },
    ]);
  };

  const handleAddItem = (type: 'service' | 'material') => {
    const newItem: LineItem = {
      id: `it_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      description: type === 'service' ? 'Serviço de campo adicional' : 'Material ou insumo de aplicação',
      quantity: 1,
      unit: type === 'service' ? 'serviço' : 'unid',
      unitPrice: 100,
      unitCost: 40,
      total: 100,
    };
    if (type === 'service') {
      setItems([...items, newItem]);
    } else {
      setMaterials([...materials, newItem]);
    }
  };

  const handleSelectPredefinedService = (srvId: string) => {
    const srv = services.find((s) => s.id === srvId);
    if (!srv) return;
    const label = (srv.title || srv.name || srv.description || 'Serviço do catálogo').trim();
    const price = Number(srv.defaultPrice ?? srv.unitPrice ?? 0) || 0;
    const cost = Number(srv.estimatedCost ?? srv.costPrice ?? srv.unitCost ?? 0) || 0;
    const newItem: LineItem = {
      id: `it_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      serviceId: srv.id,
      description: label,
      quantity: 1,
      unit: srv.unit || 'un',
      unitPrice: price,
      unitCost: cost,
      total: price,
    };
    setItems([...items, newItem]);
  };

  const updateItem = (
    type: 'service' | 'material',
    index: number,
    field: keyof LineItem,
    value: any
  ) => {
    const list = type === 'service' ? [...items] : [...materials];
    const item = { ...list[index], [field]: value } as LineItem;
    const dimFields = ['quantity', 'unitPrice', 'length', 'heightDiameter', 'criterionFactor'];
    if (dimFields.includes(field as string)) {
      if (type === 'service') {
        item.totalQuantity = lineCalcQty(item);
        item.total = lineCalcTotal(item);
      } else {
        const q = Number(item.quantity) || 0;
        const p = Number(item.unitPrice) || 0;
        item.total = q * p;
      }
    }
    list[index] = item;
    if (type === 'service') setItems(list);
    else setMaterials(list);
  };

  const removeItem = (type: 'service' | 'material', index: number) => {
    if (type === 'service') {
      setItems(items.filter((_, i) => i !== index));
    } else {
      setMaterials(materials.filter((_, i) => i !== index));
    }
  };

  const toggleChecklist = (id: string) => {
    setChecklist(
      checklist.map((c) =>
        c.id === id
          ? {
              ...c,
              completed: !c.completed,
              completedAt: !c.completed ? new Date().toISOString().replace('T', ' ').slice(0, 16) : undefined,
            }
          : c
      )
    );
  };

  const addChecklistTask = () => {
    if (!newTaskText.trim()) return;
    setChecklist([
      ...checklist,
      { id: `chk_${Date.now()}`, task: newTaskText.trim(), completed: false },
    ]);
    setNewTaskText('');
  };

  const removeChecklistTask = (id: string) => {
    setChecklist(checklist.filter((c) => c.id !== id));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'completed' && !(completionDate || '').trim()) {
      alert('Informe a Data de Conclusão Efetiva ao marcar a OS como Concluída.');
      return;
    }
    const client = clients.find((c) => c.id === clientId);

    const finalNumber = (number || id || '').trim() || id;
    const linkedQuote = quoteId ? quotes.find((x) => x.id === quoteId) : undefined;
    const updated: WorkOrder = {
      id: isEditing ? id : finalNumber,
      number: finalNumber,
      quoteId: quoteId || order?.quoteId || undefined,
      quoteNumber: linkedQuote?.number || linkedQuote?.id || (order as any)?.quoteNumber || undefined,
      clientId,
      clientName: client?.name || order?.clientName || 'Cliente Diversos',
      clientPhone: client?.phone || order?.clientPhone,
      clientDocument: client?.document || order?.clientDocument,
      companyId: companyId || order?.companyId || undefined,
      contractNumber: contractNumber || undefined,
      projectName: projectName || undefined,
      projectCode: projectCode || undefined,
      wbsCode: projectCode || undefined,
      purchaseOrderNumber: purchaseOrderNumber || undefined,
      title: title || 'Prestação de Serviços Técnicos',
      technician,
      priority,
      status,
      startDate,
      expectedEndDate,
      completionDate: status === 'completed' ? (completionDate || undefined) : (completionDate || undefined),
      location: location || client?.address || 'Local do cliente',
      requesterId: requesterId || undefined,
      requesterName: requesterName || undefined,
      requesterRole: requesterRole || undefined,
      requesterPhone: requesterPhone || undefined,
      items,
      materials,
      checklist,
      serviceNotes,
      totalPrice,
      totalCost,
      paymentStatus,
      clientSignature: clientSignature || undefined,
      technicianSignature: technicianSignature || undefined,
      createdAt: order?.createdAt || new Date().toISOString(),
      history: order?.history || [
        {
          id: `log_${Date.now()}`,
          date: new Date().toISOString().replace('T', ' ').slice(0, 16),
          message: 'Ordem de serviço cadastrada',
          author: technician || 'Administrador',
        },
      ],
    };

    onSave(updated);
  };

  return (
    <>
      <div className="sap-object-page w-full min-h-[calc(100vh-2.75rem)] bg-[#f5f6f7] flex flex-col">
        <div className="w-full">
          {/* Header */}
                <div className="bg-white border-b border-[#d9dde1] px-4 sm:px-6 py-2 shrink-0 sticky top-0 z-30">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-[#6a6d70] font-mono">{number || id} · {isEditing ? 'Alterar' : 'Incluir'}</p>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1d2d3e] tracking-tight">
              {isEditing ? 'Alterar Ordem de Serviço' : 'Nova Ordem de Serviço'}
            </h1>
            {title ? <p className="text-sm text-[#6a6d70] mt-0.5 truncate max-w-xl">{title}</p> : null}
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
          ['itens', 'Itens e execução']] as const).map(([tid, tlab]) => (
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
<form onSubmit={handleSave} className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto p-2 sm:p-3 space-y-3">
          {formTab === 'geral' && (
            <div className="space-y-4">
            {/* General Information Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Nº da OS *</label>
                <input
                  type="text"
                  required
                  value={number}
                  onChange={(e) => {
                    const v = e.target.value;
                    setNumber(v);
                    if (!isEditing) setId(v);
                  }}
                  placeholder="Ex: OS-2026-001"
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 font-mono placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-xs font-medium text-neutral-300">Orçamento / Proposta de origem</label>
                <select
                  value={quoteId}
                  onChange={(e) => handleQuoteChange(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value="">— Sem vínculo / avulsa —</option>
                  {quotes.map((q) => (
                    <option key={q.id} value={q.id}>
                      {(q.number || q.id)}
                      {q.clientName ? ` · ${q.clientName}` : ''}
                      {q.title ? ` · ${q.title}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2 space-y-1">
                <label className="text-xs font-medium text-neutral-300">Título / Objeto do Serviço *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Manutenção Preventiva e Calafetação Térmica"
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
                />
                {quoteId && (() => {
                  const q = quotes.find((x) => x.id === quoteId);
                  const qNum = q?.number || q?.id || quoteId;
                  return (
                    <p className="text-[11px] text-neutral-400 mt-1">
                      Proposta / Orçamento vinculada: <span className="font-mono text-amber-400/90">{qNum}</span>
                      {q?.title ? ` — ${q.title}` : ''}
                    </p>
                  );
                })()}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Cliente *</label>
                <select
                  value={clientId}
                  onChange={(e) => {
                    const newId = e.target.value;
                    setClientId(newId);
                    const sel = clients.find((c) => c.id === newId);
                    if (sel && !location) setLocation(sel.address || '');
                    const defaultReq = sel?.requesters?.find((r) => r.isDefault) || sel?.requesters?.[0];
                    if (defaultReq) {
                      setRequesterId(defaultReq.id);
                      setRequesterName(defaultReq.name);
                      setRequesterRole(defaultReq.role || 'Supervisor');
                      setRequesterPhone(defaultReq.phone || '');
                    } else {
                      setRequesterId('');
                      setRequesterName(sel?.contactPerson || '');
                      setRequesterRole(sel?.contactRole || 'Supervisor');
                      setRequesterPhone(sel?.phone || '');
                    }
                    // Responsável técnico do cadastro do cliente
                    const techName = resolveTechnicianFromClient(sel);
                    if (techName) setTechnician(techName);
                  }}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none cursor-pointer"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.type.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              {/* Solicitante / Supervisor do Cliente */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300 flex items-center justify-between">
                  <span>Solicitante / Supervisor (Cliente)</span>
                  {clients.find((c) => c.id === clientId)?.requesters?.length ? (
                    <span className="text-[10px] text-amber-400 font-mono">
                      {clients.find((c) => c.id === clientId)?.requesters?.length} cadastrados
                    </span>
                  ) : null}
                </label>
                {clients.find((c) => c.id === clientId)?.requesters?.length ? (
                  <select
                    value={requesterId}
                    onChange={(e) => {
                      const selReqId = e.target.value;
                      setRequesterId(selReqId);
                      const currentClient = clients.find((c) => c.id === clientId);
                      const req = currentClient?.requesters?.find((r) => r.id === selReqId);
                      if (req) {
                        setRequesterName(req.name);
                        setRequesterRole(req.role);
                        setRequesterPhone(req.phone || '');
                      } else {
                        setRequesterName(currentClient?.contactPerson || '');
                        setRequesterRole(currentClient?.contactRole || 'Gestor do Contrato');
                        setRequesterPhone(currentClient?.phone || '');
                      }
                    }}
                    className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none cursor-pointer"
                  >
                    <option value="">
                      Contato Geral: {clients.find((c) => c.id === clientId)?.contactPerson || 'Gestor'}
                    </option>
                    {clients
                      .find((c) => c.id === clientId)
                      ?.requesters?.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} — {r.role} {r.department ? `(${r.department})` : ''} {r.isDefault ? '★ Padrão' : ''}
                        </option>
                      ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={requesterName}
                    onChange={(e) => setRequesterName(e.target.value)}
                    placeholder="Nome do supervisor ou fiscal"
                    className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                  />
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300 flex items-center justify-between">
                  <span>Responsável Técnico / Líder</span>
                  {clients.find((c) => c.id === clientId)?.assignedUserId && (
                    <span className="text-[10px] text-amber-400 font-mono">do cadastro do cliente</span>
                  )}
                </label>
                <select
                  value={
                    users.find((u) => u.name === technician)?.id ||
                    (technician ? '__custom__' : '')
                  }
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === '__custom__') return;
                    if (!v) {
                      setTechnician('');
                      return;
                    }
                    const u = users.find((x) => x.id === v);
                    setTechnician(u?.name || '');
                  }}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none cursor-pointer"
                >
                  <option value="">Selecionar responsável...</option>
                  {(() => {
                    const cli = clients.find((c) => c.id === clientId);
                    const assigned = cli?.assignedUserId
                      ? users.find((u) => u.id === cli.assignedUserId)
                      : null;
                    return (
                      <>
                        {assigned && (
                          <optgroup label="Vinculado ao cliente">
                            <option value={assigned.id}>
                              {assigned.name} — {assigned.department || assigned.role}
                            </option>
                          </optgroup>
                        )}
                        <optgroup label="Equipe da empresa">
                          {users
                            .filter((u) => u.status !== 'inactive')
                            .filter((u) => !assigned || u.id !== assigned.id)
                            .map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.name} — {u.department || u.role}
                              </option>
                            ))}
                        </optgroup>
                      </>
                    );
                  })()}
                  {technician && !users.some((u) => u.name === technician) && (
                    <option value="__custom__">{technician} (manual)</option>
                  )}
                </select>
                <input
                  type="text"
                  value={technician}
                  onChange={(e) => setTechnician(e.target.value)}
                  placeholder="Ou digite o nome do responsável técnico"
                  className="w-full mt-1 rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-1.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Status Operacional</label>
                <select
                  value={status}
                  onChange={(e) => {
                    const next = e.target.value as OSStatus;
                    setStatus(next);
                    if (next === 'completed' && !completionDate) {
                      setCompletionDate(new Date().toISOString().split('T')[0]);
                    }
                    if (next !== 'completed') {
                      // mantém histórico se já havia; não apaga automaticamente
                    }
                  }}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value="pending">Pendente / Não Iniciada</option>
                  <option value="in_progress">Em Execução</option>
                  <option value="waiting_materials">Aguardando Insumos/Peças</option>
                  <option value="completed">Concluída / Entregue</option>
                  <option value="cancelled">Cancelada</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Prioridade</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as OSPriority)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value="low">Baixa</option>
                  <option value="medium">Média / Normal</option>
                  <option value="high">Alta</option>
                  <option value="urgent">Urgente</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Data de Início</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Previsão de Término</label>
                <input
                  type="date"
                  value={expectedEndDate}
                  onChange={(e) => setExpectedEndDate(e.target.value)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none font-mono"
                />
              </div>

              {status === 'completed' && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-emerald-300">Data de Conclusão Efetiva *</label>
                  <input
                    type="date"
                    required
                    value={completionDate}
                    onChange={(e) => setCompletionDate(e.target.value)}
                    className="w-full rounded-lg border border-emerald-700/60 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-emerald-500 focus:outline-none font-mono"
                  />
                  <p className="text-[10px] text-neutral-500">Obrigatória ao marcar a OS como concluída.</p>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Status do Pagamento</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                >
                  <option value="unpaid">Não Faturado / Em Aberto</option>
                  <option value="partial">Parcialmente Pago</option>
                  <option value="paid">Totalmente Quitado</option>
                </select>
              </div>

              <div className="md:col-span-3 space-y-1">
                <label className="text-xs font-medium text-neutral-300">Local / Endereço de Execução</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ex: Fábrica 2 - Setor de Caldeiras e Compressores"
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>
            </div>
          )}
          {formTab === 'itens' && (
            <div className="space-y-4">

            {/* Services List */}
            <div className="space-y-3 border-t border-neutral-800 pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-200">Mão de Obra e Serviços</h3>
                  <p className="text-xs text-neutral-400">Especifique os serviços prestados nesta OS</p>
                </div>
                <div className="flex items-center gap-2">
                  {services.length > 0 && (
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          handleSelectPredefinedService(e.target.value);
                          e.target.value = '';
                        }
                      }}
                      defaultValue=""
                      className="rounded-lg border border-neutral-700 bg-neutral-800 px-2.5 py-1.5 text-xs text-neutral-300 hover:text-white"
                    >
                      <option value="" disabled>+ Do Catálogo de Preços...</option>
                      {services.map((s) => {
                        const label = s.title || s.name || s.code || s.id;
                        const price = Number(s.defaultPrice ?? s.unitPrice ?? 0) || 0;
                        return (
                          <option key={s.id} value={s.id}>
                            {label} ({formatCurrency(price)}/{s.unit || 'un'})
                          </option>
                        );
                      })}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => handleAddItem('service')}
                    className="flex items-center gap-1 rounded-lg border border-neutral-700 bg-neutral-800 px-2.5 py-1.5 text-xs font-medium text-neutral-300 hover:bg-neutral-700 hover:text-white transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar Serviço
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {items.map((it, idx) => (
                  <div
                    key={it.id || idx}
                    className="bg-neutral-800/50 p-2.5 rounded-lg border border-neutral-800 space-y-2"
                  >
                    <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                      <select
                        value={it.equipmentId || ''}
                        onChange={(e) => {
                          const eqId = e.target.value;
                          const eq = equipmentTags.find((x) => x.id === eqId);
                          setItems((prev) => {
                            const list = [...prev];
                            const row = { ...list[idx] };
                            if (!eqId || !eq) {
                              row.equipmentId = undefined;
                              row.equipmentTag = undefined;
                              row.equipmentName = undefined;
                            } else {
                              row.equipmentId = eq.id;
                              row.equipmentTag = eq.tag;
                              row.equipmentName = eq.name;
                              if (eq.length && !row.length) row.length = eq.length;
                              if (eq.diameter && !row.heightDiameter) row.heightDiameter = eq.diameter;
                            }
                            list[idx] = row;
                            return list;
                          });
                        }}
                        className="sm:w-44 rounded-lg border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-[11px] font-mono text-amber-300 focus:border-amber-500 focus:outline-none"
                      >
                        <option value="">TAG / Equipamento...</option>
                        {equipmentTags
                          .filter((e) => !clientId || !e.clientId || e.clientId === clientId)
                          .map((e) => (
                            <option key={e.id} value={e.id}>
                              {e.tag} — {e.name}
                            </option>
                          ))}
                      </select>
                      <input
                        type="text"
                        value={it.description}
                        onChange={(e) => updateItem('service', idx, 'description', e.target.value)}
                        placeholder="Descrição do serviço"
                        className="flex-1 bg-transparent border-b border-neutral-700 px-1 py-1 text-xs text-neutral-200 focus:border-amber-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeItem('service', idx)}
                        className="p-1.5 text-neutral-500 hover:text-red-400 transition-colors shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {it.equipmentTag && (
                      <p className="text-[10px] text-neutral-500">
                        TAG: <span className="font-mono text-amber-400">{it.equipmentTag}</span>
                        {it.equipmentName ? ` — ${it.equipmentName}` : ''}
                      </p>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                      <div>
                        <label className="text-[9px] text-neutral-500 uppercase">Comp.</label>
                        <input
                          type="number"
                          step="any"
                          value={it.length ?? ''}
                          onChange={(e) =>
                            updateItem('service', idx, 'length', e.target.value === '' ? undefined : parseFloat(e.target.value) || 0)
                          }
                          className="w-full bg-neutral-800 border border-neutral-700 rounded px-1.5 py-1.5 text-center text-xs font-mono text-neutral-200 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-neutral-500 uppercase">Ø/Alt.</label>
                        <input
                          type="number"
                          step="any"
                          value={it.heightDiameter ?? ''}
                          onChange={(e) =>
                            updateItem(
                              'service',
                              idx,
                              'heightDiameter',
                              e.target.value === '' ? undefined : parseFloat(e.target.value) || 0,
                            )
                          }
                          className="w-full bg-neutral-800 border border-neutral-700 rounded px-1.5 py-1.5 text-center text-xs font-mono text-neutral-200 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-neutral-500 uppercase">Fator</label>
                        <input
                          type="number"
                          step="any"
                          value={it.criterionFactor ?? 1}
                          onChange={(e) =>
                            updateItem('service', idx, 'criterionFactor', parseFloat(e.target.value) || 1)
                          }
                          className="w-full bg-neutral-800 border border-neutral-700 rounded px-1.5 py-1.5 text-center text-xs font-mono text-cyan-300 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-neutral-500 uppercase">Qtd</label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={it.quantity}
                          onChange={(e) => updateItem('service', idx, 'quantity', parseFloat(e.target.value) || 0)}
                          className="w-full bg-neutral-800 border border-neutral-700 rounded px-1.5 py-1.5 text-center text-xs font-mono text-neutral-200 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-neutral-500 uppercase">Unid</label>
                        <input
                          type="text"
                          value={it.unit || ''}
                          onChange={(e) => updateItem('service', idx, 'unit', e.target.value)}
                          className="w-full bg-neutral-800 border border-neutral-700 rounded px-1.5 py-1.5 text-center text-xs text-neutral-300 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] text-neutral-500 uppercase">Preço unit.</label>
                        <div className="relative">
                          <span className="absolute left-1.5 top-1.5 text-[10px] text-neutral-500">R$</span>
                          <input
                            type="number"
                            step="0.01"
                            value={it.unitPrice}
                            onChange={(e) => updateItem('service', idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                            className="w-full bg-neutral-800 border border-neutral-700 rounded pl-6 pr-1 py-1.5 text-right text-xs font-mono text-neutral-200 focus:outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[9px] text-neutral-500 uppercase">Total</label>
                        <div className="w-full bg-neutral-900/80 border border-amber-500/30 rounded px-2 py-1.5 text-right font-mono text-xs font-bold text-amber-400">
                          {formatCurrency(it.total)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Materials List */}
            <div className="space-y-3 border-t border-neutral-800 pt-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-neutral-200">Materiais e Insumos</h3>
                  <p className="text-xs text-neutral-400">Produtos ou peças aplicados na execução</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddItem('material')}
                  className="flex items-center gap-1 rounded-lg border border-neutral-700 bg-neutral-800 px-2.5 py-1.5 text-xs font-medium text-neutral-300 hover:bg-neutral-700 hover:text-white transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar Material
                </button>
                {catalogMaterials.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        bindCatalogMaterial(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="rounded-lg border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-xs text-neutral-100 max-w-[220px]"
                  >
                    <option value="">+ Material do catálogo...</option>
                    {catalogMaterials.map((m) => (
                      <option key={m.id} value={m.id}>
                        {(m.code ? `${m.code} · ` : '') + (m.title || m.name)}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {materials.length === 0 ? (
                <div className="p-4 rounded-lg border border-dashed border-neutral-800 text-center text-xs text-neutral-500">
                  Nenhum material cadastrado nesta OS. Clique acima para incluir insumos ou peças.
                </div>
              ) : (
                <div className="space-y-2">
                  {materials.map((mat, idx) => (
                    <div
                      key={mat.id || idx}
                      className="grid grid-cols-12 gap-2 items-center bg-neutral-800/50 p-2.5 rounded-lg border border-neutral-800"
                    >
                      <div className="col-span-5">
                        <input
                          type="text"
                          value={mat.description}
                          onChange={(e) => updateItem('material', idx, 'description', e.target.value)}
                          placeholder="Nome do material"
                          className="w-full bg-transparent border-b border-neutral-700 px-1 py-1 text-xs text-neutral-200 focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                      <div className="col-span-1">
                        <input
                          type="number"
                          min="0.1"
                          step="any"
                          value={mat.quantity}
                          onChange={(e) => updateItem('material', idx, 'quantity', parseFloat(e.target.value) || 0)}
                          placeholder="Qtd"
                          className="w-full bg-neutral-800 border border-neutral-700 rounded px-1.5 py-1 text-center text-xs font-mono text-neutral-200 focus:outline-none"
                        />
                      </div>
                      <div className="col-span-1">
                        <input
                          type="text"
                          value={mat.unit}
                          onChange={(e) => updateItem('material', idx, 'unit', e.target.value)}
                          placeholder="Unid"
                          className="w-full bg-neutral-800 border border-neutral-700 rounded px-1 py-1 text-center text-xs text-neutral-300 focus:outline-none"
                        />
                      </div>
                      <div className="col-span-2">
                        <div className="relative">
                          <span className="absolute left-1.5 top-1 text-[10px] text-neutral-500">R$</span>
                          <input
                            type="number"
                            step="0.01"
                            value={mat.unitPrice}
                            onChange={(e) => updateItem('material', idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                            placeholder="Preço"
                            className="w-full bg-neutral-800 border border-neutral-700 rounded pl-5 pr-1 py-1 text-right text-xs font-mono text-neutral-200 focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="col-span-2 text-right">
                        <span className="font-mono text-xs font-semibold text-amber-400">
                          {formatCurrency(mat.total)}
                        </span>
                      </div>
                      <div className="col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => removeItem('material', idx)}
                          className="p-1 text-neutral-500 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Checklist */}
            <div className="space-y-3 border-t border-neutral-800 pt-5">
              <div>
                <h3 className="text-sm font-semibold text-neutral-200">Checklist Operacional e Verificação</h3>
                <p className="text-xs text-neutral-400">Controle de qualidade e segurança em campo</p>
              </div>

              <div className="space-y-2">
                {checklist.map((chk) => (
                  <div
                    key={chk.id}
                    className="flex items-center justify-between bg-neutral-800/40 p-2.5 rounded-lg border border-neutral-800"
                  >
                    <button
                      type="button"
                      onClick={() => toggleChecklist(chk.id)}
                      className="flex items-center gap-2.5 text-left text-xs"
                    >
                      {chk.completed ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="h-4 w-4 text-neutral-500 shrink-0" />
                      )}
                      <span className={chk.completed ? 'text-neutral-300 line-through' : 'text-neutral-200'}>
                        {chk.task}
                      </span>
                    </button>
                    <div className="flex items-center gap-2">
                      {chk.completedAt && (
                        <span className="text-[10px] text-neutral-500 font-mono">{chk.completedAt}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeChecklistTask(chk.id)}
                        className="text-neutral-600 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addChecklistTask();
                    }
                  }}
                  placeholder="Nova tarefa de verificação (ex: Teste de vedação sob pressão)"
                  className="flex-1 rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-xs text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={addChecklistTask}
                  className="rounded-lg bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-700 border border-neutral-700"
                >
                  Adicionar
                </button>
              </div>
            </div>

            {/* Notes & Digital Signatures */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-neutral-800 pt-5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-neutral-300">Observações Técnicas / Relatório</label>
                <textarea
                  rows={4}
                  value={serviceNotes}
                  onChange={(e) => setServiceNotes(e.target.value)}
                  placeholder="Detalhes adicionais, anomalias encontradas, instruções especiais..."
                  className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 p-3 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
                />
              </div>

              {/* Digital Signatures Box */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-neutral-300">Assinaturas no Dispositivo (Sem Papel)</label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="border border-neutral-800 bg-neutral-800/30 p-3 rounded-lg text-center flex flex-col justify-between">
                    <p className="text-[11px] font-medium text-neutral-300 mb-1">Assinatura do Técnico</p>
                    {technicianSignature ? (
                      <div className="bg-white p-1 rounded my-1">
                        <img src={technicianSignature} alt="Assinatura Técnico" className="h-10 object-contain mx-auto" />
                      </div>
                    ) : (
                      <div className="h-10 flex items-center justify-center text-[10px] text-neutral-500">Pendente</div>
                    )}
                    <button
                      type="button"
                      onClick={() => setSignatureMode('tech')}
                      className="mt-1 flex items-center justify-center gap-1 text-[11px] text-amber-400 hover:text-amber-300 font-medium"
                    >
                      <PenTool className="h-3 w-3" />
                      {technicianSignature ? 'Refazer' : 'Assinar'}
                    </button>
                  </div>

                  <div className="border border-neutral-800 bg-neutral-800/30 p-3 rounded-lg text-center flex flex-col justify-between">
                    <p className="text-[11px] font-medium text-neutral-300 mb-1">Assinatura do Cliente</p>
                    {clientSignature ? (
                      <div className="bg-white p-1 rounded my-1">
                        <img src={clientSignature} alt="Assinatura Cliente" className="h-10 object-contain mx-auto" />
                      </div>
                    ) : (
                      <div className="h-10 flex items-center justify-center text-[10px] text-neutral-500">Pendente</div>
                    )}
                    <button
                      type="button"
                      onClick={() => setSignatureMode('client')}
                      className="mt-1 flex items-center justify-center gap-1 text-[11px] text-amber-400 hover:text-amber-300 font-medium"
                    >
                      <PenTool className="h-3 w-3" />
                      {clientSignature ? 'Refazer' : 'Assinar'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Financial Summary & Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between border-t border-neutral-800 pt-5 gap-4">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-[10px] uppercase tracking-wide text-neutral-400">Custo Estimado</span>
                  <p className="font-mono text-sm font-semibold text-neutral-300">{formatCurrency(totalCost)}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wide text-neutral-400">Valor Cobrado</span>
                  <p className="font-mono text-lg font-bold text-amber-400">{formatCurrency(totalPrice)}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wide text-neutral-400">Margem Bruta</span>
                  <p className="font-mono text-sm font-semibold text-emerald-400">
                    {formatCurrency(totalPrice - totalCost)} ({totalPrice > 0 ? Math.round(((totalPrice - totalCost) / totalPrice) * 100) : 0}%)
                  </p>
                </div>
              </div>

            </div>
            </div>
          )}

              <div className="flex items-center justify-end gap-3 sticky bottom-0 bg-[#f5f6f7] border-t border-neutral-200 py-3 mt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg px-4 py-2 text-xs font-medium text-neutral-400 hover:bg-neutral-800 hover:text-white transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-amber-500 px-6 py-2.5 text-xs font-semibold text-neutral-950 transition-colors hover:bg-amber-400 shadow-md"
                >
                  Salvar Ordem de Serviço
                </button>
              </div>
          </div>
          </form>
        </div>
      </div>

      {/* Signature Modal */}
      {signatureMode && (
        <SignaturePad
          title={signatureMode === 'client' ? 'Assinatura do Cliente' : 'Assinatura do Responsável Técnico'}
          subtitle={
            signatureMode === 'client'
              ? 'O cliente declara o aceite e recebimento dos serviços prestados'
              : 'O responsável técnico valida a execução conforme especificações'
          }
          onSave={(dataUrl) => {
            if (signatureMode === 'client') setClientSignature(dataUrl);
            else setTechnicianSignature(dataUrl);
            setSignatureMode(null);
          }}
          onCancel={() => setSignatureMode(null)}
        />
      )}
    </>
  );
};
