import React, { useState, useMemo } from 'react';
import { Client, Company, Contract, EquipmentTag, LineItem, Quote, QuoteStatus, ServiceItem, TechnicalProposal, TechnicalServiceDetail } from '../types';
import { storage } from '../services/storage';
import { formatCurrency, lineCalcTotal, lineCalcQty } from '../utils/formatters';
import { X, Plus, Trash2, Building2, Briefcase, FileSpreadsheet, Tag, Pencil } from 'lucide-react';

interface QuoteModalProps {
  quote?: Quote | null;
  clients: Client[];
  services: ServiceItem[];
  contracts?: Contract[];
  equipmentTags?: EquipmentTag[];
  launchAssets?: import('../types').LaunchAsset[];
  companies?: Company[];
  /** Empresa ativa (padrões comerciais/técnicos) */
  company?: Company | null;
  onClose: () => void;
  onSave: (quote: Quote) => void;
  onSaveEquipmentTag?: (item: EquipmentTag) => void;
}

/** Hierarquia: TAG (1) → Serviço (1.1) → Detalhamento (1.1.1) */
function buildQuoteHierarchy(items: any[]) {
  type Svc = { item: any; idx: number };
  type Group = { key: string; tag: string; tagName: string; services: Svc[] };
  const groups: Group[] = [];
  const map = new Map<string, Group>();
  items.forEach((item, idx) => {
    const key = String(item.equipmentId || item.equipmentTag || item.tag || `_none_${idx}`);
    let g = map.get(key);
    if (!g) {
      g = {
        key,
        tag: item.equipmentTag || item.tag || '—',
        tagName: item.equipmentName || '',
        services: [],
      };
      map.set(key, g);
      groups.push(g);
    } else {
      // prefer non-empty names
      if (!g.tagName && item.equipmentName) g.tagName = item.equipmentName;
      if ((!g.tag || g.tag === '—') && (item.equipmentTag || item.tag)) g.tag = item.equipmentTag || item.tag;
    }
    g.services.push({ item, idx });
  });
  return groups;
}

export const QuoteModal: React.FC<QuoteModalProps> = ({
  quote,
  clients,
  services,
  contracts = [],
  equipmentTags = [],
  launchAssets = [],
  companies = [],
  company = null,
  onClose,
  onSave,
  onSaveEquipmentTag,
}) => {
  const isEditing = !!quote;
  const [formTab, setFormTab] = useState<'geral' | 'itens' | 'materiais' | 'tecnica' | 'condicoes'>('geral');
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [editingMaterialIndex, setEditingMaterialIndex] = useState<number | null>(null);
  const [itemDraft, setItemDraft] = useState<LineItem | null>(null);
  /** TAG ativo para lançar serviços (hierarquia TAG → Serviço → Detalhe) */
  const [activeTagId, setActiveTagId] = useState<string>('');
  const [showServiceMenu, setShowServiceMenu] = useState(false);

  const [materialDraft, setMaterialDraft] = useState<LineItem | null>(null);
  const currentYear = new Date().getFullYear();

  const [id, setId] = useState(
    quote?.id || quote?.number || `ORC-${currentYear}-${String(storage.getQuotes().length + 1).padStart(3, '0')}`
  );
  const [clientId, setClientId] = useState(quote?.clientId || clients[0]?.id || '');
  const initialClient = clients.find((c) => c.id === (quote?.clientId || clients[0]?.id));
  const initialReq =
    initialClient?.requesters?.find((r) => r.id === quote?.requesterId) ||
    initialClient?.requesters?.find((r) => r.isDefault) ||
    initialClient?.requesters?.[0];
  const [requesterId, setRequesterId] = useState(quote?.requesterId || initialReq?.id || '');
  const [requesterName, setRequesterName] = useState(
    quote?.requesterName || initialReq?.name || initialClient?.contactPerson || initialClient?.contactName || '',
  );
  const [requesterRole, setRequesterRole] = useState(
    quote?.requesterRole || initialReq?.role || 'Solicitante',
  );
  const [requesterPhone, setRequesterPhone] = useState(
    quote?.requesterPhone || initialReq?.phone || initialClient?.phone || '',
  );
  const [title, setTitle] = useState(quote?.title || '');
  const [status, setStatus] = useState<QuoteStatus>(quote?.status || 'draft');
  const [contractNumber, setContractNumber] = useState(quote?.contractNumber || '');
  const [projectName, setProjectName] = useState(quote?.projectName || '');
  const [projectCode, setProjectCode] = useState(quote?.projectCode || '');
  const [purchaseOrderNumber, setPurchaseOrderNumber] = useState(quote?.purchaseOrderNumber || '');
  const [companyId, setCompanyId] = useState(
    quote?.companyId || storage.getActiveCompanyId() || companies[0]?.id || 'emp_01'
  );
  const [issueDate, setIssueDate] = useState(quote?.issueDate || new Date().toISOString().split('T')[0]);
  const [validUntil, setValidUntil] = useState(
    quote?.validUntil || new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]
  );
  const [executionDays, setExecutionDays] = useState(quote?.executionDays || 5);
  const companyDefaults = React.useMemo(() => {
    const fromProp = company;
    const fromStorage = storage.getCompany?.() || storage.getActiveCompany?.();
    const fromList =
      (companies || []).find((c) => c.isDefault) ||
      (companies || []).find((c) => c.id === (fromStorage as any)?.id) ||
      (companies || [])[0];
    const base = { ...(fromStorage || {}), ...(fromList || {}), ...(fromProp || {}) } as any;
    return base;
  }, [company, companies]);
  const [paymentTerms, setPaymentTerms] = useState(
    quote?.paymentTerms ||
      companyDefaults.defaultPaymentTerms ||
      '50% de entrada + 50% na conclusão dos serviços via Pix ou boleto.',
  );
  const [warrantyTerms, setWarrantyTerms] = useState(
    quote?.warrantyTerms ||
      companyDefaults.defaultWarrantyTerms ||
      companyDefaults.defaultTerms ||
      'Garantia de 12 meses conforme normas técnicas.',
  );
  const [notes, setNotes] = useState(quote?.notes || '');

  // Proposta técnica (editável)
  const tp0 = quote?.technicalProposal;
  const [techObjective, setTechObjective] = useState(tp0?.objective || 'Fornecer isolamento térmico industrial conforme especificações técnicas e normas aplicáveis, garantindo desempenho térmico, segurança e integridade dos ativos.');
  const [techScope, setTechScope] = useState(tp0?.scope || 'Execução de serviços de isolamento térmico em tubulações, equipamentos e acessórios, incluindo preparação de superfície, aplicação de isolante, acabamento e inspeção visual.');
  const [techMethodology, setTechMethodology] = useState(tp0?.methodology || companyDefaults.defaultTechMethodology || '1) Mobilização e análise de risco\n2) Preparação e limpeza da superfície\n3) Aplicação do isolante conforme espessura especificada\n4) Instalação de barreiras e acabamento (jacketing)\n5) Inspeção final e liberação');
  const [techStandards, setTechStandards] = useState(tp0?.standards || 'ABNT NBR aplicáveis; normas internas do cliente; procedimentos de trabalho seguro (PTS); recomendações dos fabricantes de isolante.');
  const [techMaterials, setTechMaterials] = useState(tp0?.materials || companyDefaults.defaultTechMaterials || '');
  const [techSafety, setTechSafety] = useState(tp0?.safety || companyDefaults.defaultTechSafety || 'Cumprimento das normas de segurança do cliente e da contratada; uso de EPI; análise preliminar de risco; permissão de trabalho quando exigido.');
  const [techQuality, setTechQuality] = useState(tp0?.quality || companyDefaults.defaultTechQuality || 'Inspeção dimensional e visual; verificação de espessura e continuidade do isolante; registro fotográfico quando solicitado; eventual termografia sob acordo contratual.');
  const [techEquipment, setTechEquipment] = useState(tp0?.equipmentTools || companyDefaults.defaultTechEquipment || 'Ferramentas manuais e elétricas adequadas; andaimes/plataformas conforme necessidade da obra; equipamentos de medição (trena, paquímetro).');
  const [techPremises, setTechPremises] = useState(tp0?.premises || companyDefaults.defaultTechPremises || 'Acesso liberado às frentes de serviço; energia e utilidades disponíveis; isolamentos a quente/frio conforme condições informadas pelo cliente; liberação de PT.');
  const [techExclusions, setTechExclusions] = useState(tp0?.exclusions || companyDefaults.defaultTechExclusions || 'Serviços não discriminados na proposta comercial; fornecimento de energia/utilidades; andaimes estruturais de grande porte quando não cotados; intervenções em equipamentos energizados sem PT.');
  const [techTeam, setTechTeam] = useState(tp0?.teamNotes || companyDefaults.defaultTechTeam || 'Equipe composta por encarregado, isoladores e ajudantes dimensionada conforme cronograma e volume de serviço.');
  const [techSchedule, setTechSchedule] = useState(tp0?.scheduleNotes || companyDefaults.defaultTechSchedule || '');
  const [techServiceDetails, setTechServiceDetails] = useState<TechnicalServiceDetail[]>(() => {
    if (tp0?.serviceDetails?.length) return tp0.serviceDetails;
    return [];
  });

  // Garante padrões da empresa em NOVA proposta (comerciais + técnicos)
  React.useEffect(() => {
    if (quote) return; // edição: não sobrescrever
    const d = companyDefaults || {};
    if (d.defaultPaymentTerms) setPaymentTerms(d.defaultPaymentTerms);
    if (d.defaultWarrantyTerms || d.defaultTerms) {
      setWarrantyTerms(d.defaultWarrantyTerms || d.defaultTerms);
    }
    if (d.defaultTechMethodology) setTechMethodology(d.defaultTechMethodology);
    if (d.defaultTechMaterials != null && d.defaultTechMaterials !== undefined) {
      setTechMaterials(d.defaultTechMaterials || '');
    }
    if (d.defaultTechEquipment) setTechEquipment(d.defaultTechEquipment);
    if (d.defaultTechPremises) setTechPremises(d.defaultTechPremises);
    if (d.defaultTechExclusions) setTechExclusions(d.defaultTechExclusions);
    if (d.defaultTechTeam) setTechTeam(d.defaultTechTeam);
    if (d.defaultTechSchedule != null) setTechSchedule(d.defaultTechSchedule || '');
    if (d.defaultTechQuality) setTechQuality(d.defaultTechQuality);
    if (d.defaultTechSafety) setTechSafety(d.defaultTechSafety);
    if (d.defaultValidityDays && !quote) {
      // validUntil pode ser calculado em outro ponto; só reforça se existir setter local
    }
  }, [quote, companyDefaults]);

  const [discount, setDiscount] = useState(quote?.discount || 0);

  // Contratos cadastrados (tabela de contratos) + números já usados em OS/orçamentos
  const contractOptions = useMemo(() => {
    const fromTable = (contracts || []).map((c) => ({
      id: c.id,
      number: (c.number || '').trim(),
      label: `${(c.number || '').trim()}${c.clientName ? ` — ${c.clientName}` : ''}${c.title ? ` · ${c.title}` : ''}`,
      clientId: c.clientId,
      status: c.status,
    })).filter((c) => c.number);
    const seen = new Set(fromTable.map((c) => c.number.toLowerCase()));
    const extras: { id: string; number: string; label: string; clientId?: string; status?: string }[] = [];
    storage.getQuotes().forEach((q) => {
      const n = q.contractNumber?.trim();
      if (n && !seen.has(n.toLowerCase())) {
        seen.add(n.toLowerCase());
        extras.push({ id: `hist_${n}`, number: n, label: `${n} (histórico)` });
      }
    });
    storage.getWorkOrders().forEach((w) => {
      const n = w.contractNumber?.trim();
      if (n && !seen.has(n.toLowerCase())) {
        seen.add(n.toLowerCase());
        extras.push({ id: `hist_${n}`, number: n, label: `${n} (histórico)` });
      }
    });
    return [...fromTable, ...extras];
  }, [contracts]);

  const existingProjects = useMemo(() => {
    const set = new Set<string>();
    storage.getQuotes().forEach((q) => { if (q.projectName?.trim()) set.add(q.projectName.trim()); });
    storage.getWorkOrders().forEach((w) => { if (w.projectName?.trim()) set.add(w.projectName.trim()); });
    return Array.from(set);
  }, []);

  const [items, setItems] = useState<LineItem[]>(
    quote?.items || [
      {
        id: `it_${Date.now()}`,
        description: 'Mão de obra especializada e execução técnica',
        length: undefined,
        heightDiameter: undefined,
        quantity: 1,
        criterionFactor: 1,
        unit: 'serviço',
        unitPrice: 2500,
        unitCost: 1000,
        total: 2500,
      },
    ]
  );

  const hierarchyMeta = useMemo(() => {
    const groups = buildQuoteHierarchy(items);
    const tagNum = new Map<number, string>();
    const svcNum = new Map<number, string>();
    const firstInTag = new Set<number>();
    groups.forEach((g, gi) => {
      g.services.forEach((s, si) => {
        if (si === 0) firstInTag.add(s.idx);
        tagNum.set(s.idx, String(gi + 1));
        svcNum.set(s.idx, `${gi + 1}.${si + 1}`);
      });
    });
    return { groups, tagNum, svcNum, firstInTag };
  }, [items]);

const [materials, setMaterials] = useState<LineItem[]>(quote?.materials || []);

  const isMaterialCatalog = (s: ServiceItem) => {
    if (s.itemType === 'material') return true;
    if (s.itemType === 'labor' || s.itemType === 'service') return false;
    const c = (s.category || '').toLowerCase();
    return c.includes('material') || c.includes('insumo') || c.includes('peça') || c.includes('peca');
  };
  const catalogServices = (services || []).filter((s) => !isMaterialCatalog(s));
  const catalogMaterials = (services || []).filter(isMaterialCatalog);

  const bindCatalogMaterial = (matId: string) => {
    const m = (services || []).find((s) => s.id === matId);
    if (!m) return;
    const price = Number(m.defaultPrice ?? m.unitPrice ?? 0) || 0;
    const cost = Number(m.estimatedCost ?? m.costPrice ?? 0) || 0;
    const label = (m.title || m.name || 'Material').trim();
    setMaterials((prev) => [
      ...prev,
      {
        id: `mat_${Date.now()}`,
        description: label,
        quantity: 1,
        unit: m.unit || 'un',
        unitPrice: price,
        unitCost: cost,
        total: price,
        serviceId: m.id,
      },
    ]);
  };


  // Mantém detalhe técnico alinhado aos itens (depois de declarar items)
  React.useEffect(() => {
    setTechServiceDetails((prev) => {
      const byLine = new Map(prev.map((d) => [d.lineItemId || d.id, d]));
      return (items || []).map((it, i) => {
        const key = it.id || `row_${i}`;
        const existing = byLine.get(key) || (it.id ? byLine.get(it.id) : undefined);
        const svc = (services || []).find((s) => s.id === it.serviceId || s.id === (it as any).serviceId);
        // Preenche campo a campo a partir do cadastro do serviço quando vazio
        const pick = (cur?: string, fromSvc?: string) =>
          (cur && String(cur).trim()) || (fromSvc && String(fromSvc).trim()) || '';
        const code = (it as any).clientPriceCode || (it as any).serviceCode || (svc as any)?.code || '';
        const svcLabel = (it as any).serviceName || it.description || (svc as any)?.title || (svc as any)?.name || '';
        return {
          id: existing?.id || `td_${key}`,
          lineItemId: it.id,
          serviceId: it.serviceId || (svc as any)?.id,
          description: [code, svcLabel].filter(Boolean).join(' — ') || existing?.description || '',
          equipmentTag: (it as any).equipmentTag || existing?.equipmentTag || '',
          equipmentName: (it as any).equipmentName || existing?.equipmentName || '',
          technicalSpec: pick(existing?.technicalSpec, (svc as any)?.technicalSpec),
          applicationMethod: pick(existing?.applicationMethod, (svc as any)?.applicationMethod),
          thickness: pick(existing?.thickness, (svc as any)?.thickness),
          density: pick(existing?.density, (svc as any)?.density),
          operatingTemp: pick(existing?.operatingTemp, (svc as any)?.operatingTemp),
          finish: pick(existing?.finish, (svc as any)?.finish),
          norms: pick(existing?.norms, (svc as any)?.norms),
          notes: pick(existing?.notes, (svc as any)?.technicalNotes),
          launchAssets: (it as any).launchAssets || existing?.launchAssets || [],
        } as TechnicalServiceDetail;
      });
    });
  }, [items, services]);

  const updateTechDetail = (index: number, field: keyof TechnicalServiceDetail, value: string) => {
    setTechServiceDetails((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const [showNewTagFor, setShowNewTagFor] = useState<number | null>(null);
  const [newTagCode, setNewTagCode] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [newTagKind, setNewTagKind] = useState('linha');
  const [localEquipmentTags, setLocalEquipmentTags] = useState<EquipmentTag[]>(equipmentTags);

  // Sync when parent list changes
  React.useEffect(() => {
    setLocalEquipmentTags(equipmentTags);
  }, [equipmentTags]);


  // Totals
  const subtotalServices = items.reduce((acc, i) => acc + (Number(i.total) || 0), 0);
  const subtotalMaterials = materials.reduce((acc, m) => acc + (Number(m.total) || 0), 0);
  const totalAmount = Math.max(0, subtotalServices + subtotalMaterials - discount);

  const totalCost =
    items.reduce(
      (acc, i) =>
        acc +
        lineCalcTotal({
          length: i.length,
          heightDiameter: i.heightDiameter,
          quantity: i.quantity,
          criterionFactor: i.criterionFactor,
          unitPrice: i.unitCost || 0,
        }),
      0,
    ) +
    materials.reduce((acc, m) => acc + (Number(m.quantity) || 0) * (Number(m.unitCost) || 0), 0);

  const estimatedProfit = totalAmount - totalCost;


  const matchedContract = (contracts || []).find(
    (c) =>
      c.number &&
      contractNumber &&
      c.number.trim().toLowerCase() === contractNumber.trim().toLowerCase(),
  );
  const contractPrices = matchedContract?.priceItems?.filter((p) => p.isActive !== false) || [];

  const handleSelectContractPrice = (itemId: string) => {
    const row = contractPrices.find((p) => p.id === itemId);
    if (!row) return;
    const price = Number(row.unitPrice) || 0;
    const cost = Number(row.unitCost) || 0;
    const factor = Number(row.criterionFactor) > 0 ? Number(row.criterionFactor) : 1;
    const newItem: LineItem = {
      id: `it_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      serviceId: row.serviceId,
      clientPriceCode: row.clientPriceCode || row.code || undefined,
      description: row.description,
      length: undefined,
      heightDiameter: undefined,
      quantity: 1,
      criterionFactor: factor,
      unit: row.unit || 'un',
      unitPrice: price,
      unitCost: cost,
      totalQuantity: lineCalcQty({ quantity: 1, criterionFactor: factor }),
      total: lineCalcTotal({ quantity: 1, criterionFactor: factor, unitPrice: price }),
    };
    if (!activeTagId) {
      alert('Selecione ou lance um TAG antes de adicionar o serviço.');
      return;
    }
    const tag = localEquipmentTags.find((e) => e.id === activeTagId);
    const bound = tag
      ? { ...newItem, equipmentId: tag.id, equipmentTag: tag.tag, equipmentName: tag.name }
      : newItem;
    setItems((prev) => [...prev, bound]);
    setEditingItemIndex(items.length);
    setItemDraft({ ...bound });
    setShowServiceMenu(false);
  };


  const activeTag = localEquipmentTags.find((e) => e.id === activeTagId);

  const withActiveTag = (item: LineItem): LineItem => {
    if (!activeTag) return item;
    return {
      ...item,
      equipmentId: activeTag.id,
      equipmentTag: activeTag.tag,
      equipmentName: activeTag.name,
    };
  };

  const ensureActiveTagOrAlert = () => {
    if (activeTagId) return true;
    alert('Selecione ou lance um TAG antes de adicionar o serviço.');
    return false;
  };

  const handleAddItem = (type: 'service' | 'material') => {
    const newItem: LineItem = {
      id: `it_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      description: type === 'service' ? '' : 'Material ou insumo',
      length: undefined,
      heightDiameter: undefined,
      quantity: 1,
      criterionFactor: 1,
      unit: type === 'service' ? 'un' : 'unid',
      unitPrice: 0,
      unitCost: 0,
      total: 0,
      serviceTotal: 0,
      launchAssets: [],
      totalQuantity: 0,
    };
    if (type === 'service') {
      if (!ensureActiveTagOrAlert()) return;
      const bound = withActiveTag(newItem);
      setItems([...items, bound]);
      setEditingItemIndex(items.length);
      setItemDraft({ ...bound });
    } else setMaterials([...materials, newItem]);
  };

  const handleSelectPredefinedService = (srvId: string) => {
    const srv = services.find((s) => s.id === srvId);
    if (!srv) return;
    const label = (srv.title || srv.name || srv.description || 'Serviço do catálogo').trim();
    const price = Number(srv.defaultPrice ?? srv.unitPrice ?? 0) || 0;
    const cost = Number(srv.estimatedCost ?? srv.costPrice ?? srv.unitCost ?? 0) || 0;
    const factor = Number(srv.criterionFactor) > 0 ? Number(srv.criterionFactor) : 1;
    const newItem: LineItem = {
      id: `it_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      serviceId: srv.id,
      description: label,
      length: undefined,
      heightDiameter: undefined,
      quantity: 1,
      criterionFactor: factor,
      unit: srv.unit || 'un',
      unitPrice: price,
      unitCost: cost,
      totalQuantity: 0,
      total: 0,
      serviceTotal: 0,
      launchAssets: [],
    };
    if (!ensureActiveTagOrAlert()) return;
    const bound = withActiveTag(newItem);
    setItems([...items, bound]);
    setEditingItemIndex(items.length);
    setItemDraft({ ...bound });
    setShowServiceMenu(false);
  };


  const bindEquipmentToLine = (index: number, eqId: string) => {
    if (eqId === '__new__') {
      setShowNewTagFor(index);
      setNewTagCode('');
      setNewTagName('');
      setNewTagKind('linha');
      return;
    }
    setShowNewTagFor(null);
    const eq = localEquipmentTags.find((e) => e.id === eqId);
    setItems((prev) => {
      const list = [...prev];
      const item = { ...list[index] };
      if (!eqId || !eq) {
        item.equipmentId = undefined;
        item.equipmentTag = undefined;
        item.equipmentName = undefined;
      } else {
        item.equipmentId = eq.id;
        item.equipmentTag = eq.tag;
        item.equipmentName = eq.name;
        if (eq.length && !item.length) item.length = eq.length;
        if (eq.diameter && !item.heightDiameter) item.heightDiameter = eq.diameter;
        if (eq.height && !item.heightDiameter) item.heightDiameter = eq.height;
      }
      list[index] = item;
      return list;
    });
  };

  const saveInlineEquipment = (index: number) => {
    if (!newTagCode.trim() || !newTagName.trim()) {
      alert('Informe o código TAG e a descrição.');
      return;
    }
    const client = clients.find((c) => c.id === clientId);
    const created: EquipmentTag = {
      id: `eq_${Date.now()}`,
      tag: newTagCode.trim().toUpperCase(),
      name: newTagName.trim(),
      kind: newTagKind,
      clientId: clientId || undefined,
      clientName: client?.name,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    setLocalEquipmentTags((prev) => [created, ...prev]);
    // Persiste na tabela de equipamentos (callback do App + fallback direto)
    try {
      if (onSaveEquipmentTag) onSaveEquipmentTag(created);
      else storage.saveEquipmentTag(created);
    } catch (err) {
      console.error('Falha ao salvar TAG:', err);
      storage.saveEquipmentTag(created);
    }
    if (index >= 0) {
      setItems((prev) => {
        const list = [...prev];
        if (!list[index]) return prev;
        list[index] = {
          ...list[index],
          equipmentId: created.id,
          equipmentTag: created.tag,
          equipmentName: created.name,
        };
        return list;
      });
    }
    setActiveTagId(created.id);
    setShowNewTagFor(null);
    setNewTagCode('');
    setNewTagName('');
  };

  const startEditItem = (idx: number) => {
    setEditingItemIndex(idx);
    setItemDraft({ ...items[idx] });
    setShowNewTagFor(null);
  };
  const cancelEditItem = () => {
    setEditingItemIndex(null);
    setItemDraft(null);
    setShowNewTagFor(null);
  };

  const calcLaunchLine = (la: any, serviceUnitPrice: number) => {
    const L = Number(la.length) || 0;
    const H = Number(la.heightDiameter) || 0;
    const Q = Number(la.quantity) || 0;
    const F = Number(la.criterionFactor) > 0 ? Number(la.criterionFactor) : 1;
    // Qtd Total = Comp. × Ø/Alt. × Qtd × Fator (igual serviço)
    let totalQty = 0;
    if (L > 0 && H > 0) totalQty = L * H * Q * F;
    else if (L > 0) totalQty = L * Q * F;
    else if (H > 0) totalQty = H * Q * F;
    else totalQty = Q * F;
    totalQty = Math.round(totalQty * 10000) / 10000;
    const unitPrice = Number(serviceUnitPrice) || 0;
    const total = Math.round(totalQty * unitPrice * 100) / 100;
    return {
      ...la,
      length: L,
      heightDiameter: H,
      quantity: Q,
      criterionFactor: F,
      totalQuantity: totalQty,
      unitPrice,
      total,
    };
  };

  /** Margem Bruta do catálogo: (Preço − Custo) / Preço. Total = custo_lançamentos / (1 − margem/100) */
  const applyMarginToLaunches = (launchesCostSum: number, marginPercent: number) => {
    const m = Number(marginPercent) || 0;
    if (m <= 0) return Math.round(launchesCostSum * 100) / 100;
    if (m >= 100) return Math.round(launchesCostSum * 100) / 100;
    return Math.round((launchesCostSum / (1 - m / 100)) * 100) / 100;
  };

  const serviceGrossMarginPercent = (srv: any) => {
    const price = Number(srv?.defaultPrice ?? srv?.unitPrice ?? 0) || 0;
    const cost = Number(srv?.estimatedCost ?? srv?.costPrice ?? srv?.unitCost ?? 0) || 0;
    if (price <= 0) return 0;
    return Math.round(((price - cost) / price) * 10000) / 100;
  };


  const commitItemDraft = () => {
    if (editingItemIndex === null || !itemDraft) return;
    const list = [...items];
    const next: any = { ...itemDraft };
    // Campo canônico do cálculo é heightDiameter (não "height")
    if (next.height != null && next.height !== '' && (next.heightDiameter == null || next.heightDiameter === '')) {
      next.heightDiameter = Number(next.height) || 0;
    }
    if (next.heightDiameter != null) {
      next.height = next.heightDiameter;
    }
    next.totalQuantity = lineCalcQty(next);
    // Lançamentos usam preço unitário do serviço; total do serviço = soma dos lançamentos
    const unitPrice = Number(next.unitPrice) || 0;
    const unitCost = Number(next.unitCost) || 0;
    const launches = (next.launchAssets || []).map((la: any) => {
      const line = calcLaunchLine(la, unitPrice > 0 ? unitPrice : unitCost);
      return {
        ...line,
        unitPrice: unitPrice > 0 ? unitPrice : unitCost,
        unitCost,
      };
    });
    next.launchAssets = launches;
    const launchesSum = launches.reduce((s: number, la: any) => s + (Number(la.total) || 0), 0);
    next.serviceTotal = 0;
    next.launchesSubtotal = Math.round(launchesSum * 100) / 100;
    const marginPct = Number(next.marginPercent) || 0;
    next.marginPercent = marginPct;
    // Total do serviço = somente a soma dos lançamentos (preço já inclui margem do catálogo)
    next.total = Math.round(launchesSum * 100) / 100;
    next.totalQuantity = Math.round(
      launches.reduce((s: number, la: any) => s + (Number(la.totalQuantity) || 0), 0) * 10000
    ) / 10000;
    list[editingItemIndex] = next;
    setItems(list);
    cancelEditItem();
  };
  const startEditMaterial = (idx: number) => {
    setEditingMaterialIndex(idx);
    setMaterialDraft({ ...materials[idx] });
  };
  const cancelEditMaterial = () => {
    setEditingMaterialIndex(null);
    setMaterialDraft(null);
  };
  const commitMaterialDraft = () => {
    if (editingMaterialIndex === null || !materialDraft) return;
    const list = [...materials];
    const next = { ...materialDraft };
    const q = Number(next.quantity) || 0;
    const p = Number(next.unitPrice) || 0;
    next.total = q * p;
    list[editingMaterialIndex] = next;
    setMaterials(list);
    cancelEditMaterial();
  };
  const patchItemDraft = (field: keyof LineItem, value: any) => {
    setItemDraft((prev) => (prev ? { ...prev, [field]: value } : prev));
  };
  const patchMaterialDraft = (field: keyof LineItem, value: any) => {
    setMaterialDraft((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const updateItem = (type: 'service' | 'material', index: number, field: keyof LineItem, value: any) => {
    const list = type === 'service' ? [...items] : [...materials];
    const item = { ...list[index], [field]: value } as LineItem;
    const dimFields = ['quantity', 'unitPrice', 'length', 'heightDiameter', 'criterionFactor'];
    if (dimFields.includes(field as string) || field === 'unitCost') {
      if (type === 'service') {
        const unitCost = Number(item.unitCost) || 0;
        const unitPrice = Number(item.unitPrice) || 0;
        const base = unitPrice > 0 ? unitPrice : unitCost;
        const launches = (item.launchAssets || []).map((la) => calcLaunchLine(la, base));
        item.launchAssets = launches;
        const launchesSum = launches.reduce((s, la) => s + (Number(la.total) || 0), 0);
        (item as any).serviceTotal = 0;
        (item as any).launchesSubtotal = Math.round(launchesSum * 100) / 100;
        item.totalQuantity = Math.round(
          launches.reduce((s, la) => s + (Number(la.totalQuantity) || 0), 0) * 10000
        ) / 10000;
        item.total = Math.round(launchesSum * 100) / 100;
      } else {
        const q = Number(item.quantity) || 0;
        const p = Number(item.unitPrice) || 0;
        item.totalQuantity = q;
        item.total = q * p;
      }
    }
    list[index] = item;
    if (type === 'service') setItems(list);
    else setMaterials(list);
  };

  const removeItem = (type: 'service' | 'material', index: number) => {
    if (type === 'service') setItems(items.filter((_, i) => i !== index));
    else setMaterials(materials.filter((_, i) => i !== index));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === clientId);

    // Garante solicitante preenchido a partir do cadastro do cliente, se necessário
    let reqId = requesterId || '';
    let reqName = requesterName.trim() || '';
    let reqRole = requesterRole.trim() || '';
    let reqPhone = requesterPhone.trim() || '';
    if (!reqName && reqId && client?.requesters?.length) {
      const rq = client.requesters.find((r) => r.id === reqId);
      if (rq) {
        reqName = rq.name || '';
        reqRole = reqRole || rq.role || 'Solicitante';
        reqPhone = reqPhone || rq.phone || '';
      }
    }
    if (!reqName) {
      reqName = (client as any)?.contactPerson || (client as any)?.contactName || '';
    }

    const saved: Quote = {
      id,
      number: id,
      clientId,
      clientName: client?.name || quote?.clientName || 'Cliente',
      clientDocument: client?.document || quote?.clientDocument,
      clientPhone: client?.phone || quote?.clientPhone,
      clientAddress: client?.address ? `${client.address}, ${client.city} - ${client.state}` : quote?.clientAddress,
      requesterId: reqId,
      requesterName: reqName,
      requesterRole: reqRole || 'Solicitante',
      requesterPhone: reqPhone,
      title: title || 'Proposta de Prestação de Serviços',
      status,
      contractNumber: contractNumber.trim() || undefined,
      projectName: projectName.trim() || undefined,
      projectCode: projectCode.trim() || undefined,
      purchaseOrderNumber: purchaseOrderNumber.trim() || undefined,
      companyId: companyId || undefined,
      issueDate,
      validUntil,
      items,
      materials,
      discount,
      totalAmount,
      totalCost,
      estimatedProfit,
      paymentTerms,
      warrantyTerms,
      executionDays,
      notes,
      technicalProposal: {
        objective: techObjective,
        scope: techScope,
        methodology: techMethodology,
        standards: techStandards,
        materials: techMaterials,
        materialsSpec: techMaterials,
        safety: techSafety,
        quality: techQuality,
        equipmentTools: techEquipment,
        premises: techPremises,
        exclusions: techExclusions,
        teamNotes: techTeam,
        scheduleNotes: techSchedule || (executionDays ? `Prazo de execução previsto: ${executionDays} dias úteis.` : ''),
        serviceDetails: techServiceDetails,
      },
      clientSignature: quote?.clientSignature,
      convertedWorkOrderId: quote?.convertedWorkOrderId,
      createdAt: quote?.createdAt || new Date().toISOString(),
    };

    onSave(saved);
  };

  return (
    <div className="sap-object-page w-full min-h-[calc(100vh-2.75rem)] bg-[#f5f6f7] flex flex-col">
      {/* Object header */}
      <div className="bg-white border-b border-[#d9dde1] px-4 sm:px-6 py-2 shrink-0 sticky top-0 z-30">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-[#6a6d70] font-mono">{id} · {isEditing ? 'Alterar' : 'Incluir'}</p>
            <h1 className="text-xl sm:text-2xl font-bold text-[#1d2d3e] tracking-tight">
              {isEditing ? 'Alterar Orçamento / Proposta' : 'Novo Orçamento / Proposta'}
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

      {/* Tabs */}
      <div className="sap-form-tabs bg-white border-b border-[#d9dde1] px-4 sm:px-6 flex gap-1 overflow-x-auto shrink-0 sticky top-[3.25rem] z-29">
        {([
          ['geral', 'Dados gerais'],
          ['itens', `Serviços (${items.length})`],
          ['materiais', `Materiais (${materials.length})`],
          ['tecnica', 'Proposta técnica'],
          ['condicoes', 'Condições e totais'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFormTab(id)}
            className={`px-3 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
              formTab === id
                ? 'border-[var(--sap-brand,#0070f2)] text-[var(--sap-brand,#0070f2)]'
                : 'border-transparent text-[#6a6d70] hover:text-[#32363a]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave} className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto p-2 sm:p-3 space-y-3">
          {formTab === 'geral' && (
          <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#556b82]">Nº da Proposta *</label>
              <input
                type="text"
                required
                value={id}
                onChange={(e) => setId(e.target.value.trim() || id)}
                placeholder="Ex: ORC-2024-001 ou número do cliente"
                className="w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#32363a] font-mono focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
              />
              <p className="text-[10px] text-[#6a6d70]">Editável — use para registrar propostas anteriores ou numeração do cliente.</p>
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-medium text-[#556b82]">Título / Objeto da Proposta *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Isolamento Térmico de Linha de Vapor e Caldeiras"
                className="w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#1d2d3e] placeholder-[#89919a] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#556b82]">Cliente *</label>
              <select
                value={clientId}
                onChange={(e) => {
                  const newId = e.target.value;
                  setClientId(newId);
                  const sel = clients.find((c) => c.id === newId);
                  const defaultReq = sel?.requesters?.find((r) => r.isDefault) || sel?.requesters?.[0];
                  setRequesterId(defaultReq?.id || '');
                  setRequesterName(defaultReq?.name || sel?.contactPerson || sel?.contactName || '');
                  setRequesterRole(defaultReq?.role || 'Solicitante');
                  setRequesterPhone(defaultReq?.phone || sel?.phone || '');
                }}
                className="w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#1d2d3e] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#556b82]">Status da Proposta</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as QuoteStatus)}
                className="w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#1d2d3e] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
              >
                <option value="draft">Rascunho</option>
                <option value="sent">Enviado ao Cliente</option>
                <option value="approved">Aprovado pelo Cliente</option>
                <option value="rejected">Recusado</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#556b82]">Data de Emissão</label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#1d2d3e] font-mono focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#556b82]">Validade da Proposta</label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#1d2d3e] font-mono focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
              />
            </div>
          </div>


          {/* Solicitante do cliente */}
          <div className="rounded-xl border border-[#d9dde1] bg-black/30 p-4 space-y-3">
            <div>
              <h3 className="text-xs font-bold text-[#32363a] uppercase tracking-wider">Solicitante</h3>
              <p className="text-[11px] text-[#6a6d70] mt-0.5">
                Contato do cliente que pediu a proposta — transferido automaticamente para a OS na conversão
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-[11px] font-medium text-[#556b82]">Selecionar cadastrado</label>
                <select
                  value={requesterId}
                  onChange={(e) => {
                    const selId = e.target.value;
                    setRequesterId(selId);
                    const currentClient = clients.find((c) => c.id === clientId);
                    const req = currentClient?.requesters?.find((r) => r.id === selId);
                    if (req) {
                      setRequesterName(req.name || '');
                      setRequesterRole(req.role || 'Solicitante');
                      setRequesterPhone(req.phone || '');
                    }
                  }}
                  className="w-full rounded-lg border border-[#d9dde1] bg-white px-2.5 py-1.5 text-xs text-[#1d2d3e] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                >
                  <option value="">Informar manualmente...</option>
                  {(clients.find((c) => c.id === clientId)?.requesters || []).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}{r.role ? ` (${r.role})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[#556b82]">Nome do solicitante</label>
                <input
                  type="text"
                  value={requesterName}
                  onChange={(e) => {
                    setRequesterName(e.target.value);
                    setRequesterId('');
                  }}
                  placeholder="Nome completo"
                  className="w-full rounded-lg border border-[#d9dde1] bg-white px-2.5 py-1.5 text-xs text-[#1d2d3e] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[#556b82]">Cargo / Função</label>
                <input
                  type="text"
                  value={requesterRole}
                  onChange={(e) => setRequesterRole(e.target.value)}
                  placeholder="Ex: Supervisor de Manutenção"
                  className="w-full rounded-lg border border-[#d9dde1] bg-white px-2.5 py-1.5 text-xs text-[#1d2d3e] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-[11px] font-medium text-[#556b82]">Telefone / WhatsApp</label>
                <input
                  type="text"
                  value={requesterPhone}
                  onChange={(e) => setRequesterPhone(e.target.value)}
                  placeholder="(00) 00000-0000"
                  className="w-full rounded-lg border border-[#d9dde1] bg-white px-2.5 py-1.5 text-xs text-[#1d2d3e] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Contract, Project & Branch Assignment Section */}
          <div className="rounded-xl border border-[#d9dde1] bg-black/40 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#32363a] uppercase tracking-wider flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-[var(--sap-brand,#0070f2)]" />
                Vínculo por Contrato / Projeto Comercial
              </span>
              <span className="text-[10px] text-[#6a6d70]">
                Organização técnica de faturamento e medições
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Company / Branch */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[#556b82] flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-[#6a6d70]" />
                  Empresa / Filial Emissora
                </label>
                <select
                  value={companyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  className="w-full rounded-lg border border-[#d9dde1] bg-white px-2.5 py-1.5 text-xs text-[#1d2d3e] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                >
                  {companies.length > 0 ? (
                    companies.map((comp) => (
                      <option key={comp.id} value={comp.id}>
                        {comp.name} {comp.isDefault ? '(Matriz)' : ''}
                      </option>
                    ))
                  ) : (
                    <option value="emp_01">Empresa Matriz</option>
                  )}
                </select>
              </div>

              {/* Contract Number — da tabela de contratos */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[#556b82] flex items-center gap-1">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--sap-brand,#0070f2)]" />
                  Nº do Contrato (CT)
                </label>
                <select
                  value={contractNumber}
                  onChange={(e) => {
                    const num = e.target.value;
                    setContractNumber(num);
                    const ctr = (contracts || []).find(
                      (c) => (c.number || '').trim().toLowerCase() === num.trim().toLowerCase(),
                    );
                    if (ctr?.clientId) {
                      setClientId(ctr.clientId);
                    }
                  }}
                  className="w-full rounded-lg border border-[#d9dde1] bg-white px-2.5 py-1.5 text-xs text-[#1d2d3e] font-mono focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                >
                  <option value="">Sem contrato / avulso</option>
                  {contractOptions.map((c) => (
                    <option key={c.id + c.number} value={c.number}>
                      {c.label}
                    </option>
                  ))}
                </select>
                {contractOptions.length === 0 && (
                  <p className="text-[10px] text-[#6a6d70]">
                    Cadastre contratos em <strong>Contratos e Preços</strong> para vincular aqui.
                  </p>
                )}
              </div>

              {/* Project Name */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[#556b82] flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-cyan-400" />
                  Nome do Projeto / Frente
                </label>
                <input
                  type="text"
                  list="quote-projects-list"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Ex: Adequação Linha Vapor A2"
                  className="w-full rounded-lg border border-[#d9dde1] bg-white px-2.5 py-1.5 text-xs text-[#1d2d3e] placeholder-[#89919a] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                />
                <datalist id="quote-projects-list">
                  {existingProjects.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </div>

              {/* Project WBS / Tag */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[#556b82] flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5 text-emerald-400" />
                  Código WBS / Tag da Obra
                </label>
                <input
                  type="text"
                  value={projectCode}
                  onChange={(e) => setProjectCode(e.target.value)}
                  placeholder="Ex: WBS-2.4.1 ou TAG-10"
                  className="w-full rounded-lg border border-[#d9dde1] bg-white px-2.5 py-1.5 text-xs text-[#1d2d3e] placeholder-[#89919a] font-mono focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                />
              </div>

              {/* Ordem de Compra */}
              <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                <label className="text-[11px] font-medium text-[#556b82] flex items-center gap-1">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-sky-400" />
                  Nº Ordem de Compra (OC)
                </label>
                <input
                  type="text"
                  value={purchaseOrderNumber}
                  onChange={(e) => setPurchaseOrderNumber(e.target.value)}
                  placeholder="Ex: OC-2026-00451"
                  className="w-full rounded-lg border border-[#d9dde1] bg-white px-2.5 py-1.5 text-xs text-[#1d2d3e] placeholder-[#89919a] font-mono focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                />
              </div>
            </div>
            <p className="text-[10px] text-[#6a6d70] mt-1">
              Código WBS / Tag da Obra e Ordem de Compra identificam o vínculo técnico de faturamento e medição junto ao contrato/projeto.
            </p>
          </div>

          </div>
          )}

          {formTab === 'itens' && (
          <div className="sap-form-section space-y-3">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--sap-text-title,#1d2d3e)]">Serviços e Mão de Obra</h3>
                  <p className="text-xs text-[#6a6d70]">1. TAG → 2. Serviço → 3. Detalhamento</p>
                </div>
              </div>

              {/* Barra hierárquica de lançamento */}
              <div className="rounded-lg border border-[#d9dde1] bg-[#fafbfc] p-2.5 space-y-2">
                {/* 1. TAG */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[#6a6d70] w-16 shrink-0">1. TAG</span>
                  <select
                    value={activeTagId}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === '__new__') {
                        setShowNewTagFor(-1);
                        setNewTagCode('');
                        setNewTagName('');
                        setNewTagKind('linha');
                        return;
                      }
                      setActiveTagId(v);
                    }}
                    className="rounded-lg border border-[#d9dde1] bg-white px-2 py-1.5 text-xs text-[#1d2d3e] min-w-[180px] max-w-[260px]"
                  >
                    <option value="">Selecione o TAG...</option>
                    {localEquipmentTags.map((eq) => (
                      <option key={eq.id} value={eq.id}>
                        {eq.tag}{eq.name ? ` — ${eq.name}` : ''}
                      </option>
                    ))}
                    <option value="__new__">+ Novo TAG</option>
                  </select>
                  <button
                    type="button"
                    title="Alterar TAG selecionado"
                    disabled={!activeTagId}
                    onClick={() => {
                      if (!activeTag) return;
                      setShowNewTagFor(-1);
                      setNewTagCode(activeTag.tag || '');
                      setNewTagName(activeTag.name || '');
                      setNewTagKind((activeTag as any).kind || 'linha');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#d9dde1] bg-white px-2 py-1.5 text-xs text-[#32363a] hover:bg-[#eaecee] disabled:opacity-40"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Alterar
                  </button>
                  {activeTag && (
                    <span className="text-[11px] font-mono text-[var(--sap-brand,#0070f2)] truncate max-w-[200px]">
                      {activeTag.tag}{activeTag.name ? ` — ${activeTag.name}` : ''}
                    </span>
                  )}
                </div>

                {/* 2. Serviço */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[#6a6d70] w-16 shrink-0">2. Serviço</span>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowServiceMenu((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--sap-brand,#0070f2)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0064d9]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Lançar Serviço
                    </button>
                    {showServiceMenu && (
                      <>
                        <button type="button" className="fixed inset-0 z-10 cursor-default" aria-label="Fechar" onClick={() => setShowServiceMenu(false)} />
                        <div className="absolute left-0 top-full mt-1 z-20 w-64 rounded-lg border border-[#d9dde1] bg-white shadow-xl py-1 text-xs">
                          {contractPrices.length > 0 && (
                            <div className="px-2 pt-1.5 pb-1 text-[10px] font-bold uppercase text-[#6a6d70]">Catálogo do cliente (contrato)</div>
                          )}
                          {contractPrices.length > 0 && (
                            <div className="max-h-36 overflow-y-auto border-b border-[#eaecee]">
                              {contractPrices.map((p) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  className="w-full text-left px-3 py-1.5 hover:bg-[#e8f3ff] text-[#1d2d3e]"
                                  onClick={() => handleSelectContractPrice(p.id)}
                                >
                                  {(p.clientPriceCode ? `[${p.clientPriceCode}] ` : '') + (p.description || p.code || 'Item')}
                                </button>
                              ))}
                            </div>
                          )}
                          <div className="px-2 pt-1.5 pb-1 text-[10px] font-bold uppercase text-[#6a6d70]">Catálogo geral</div>
                          <div className="max-h-36 overflow-y-auto border-b border-[#eaecee]">
                            {catalogServices.length === 0 ? (
                              <p className="px-3 py-1.5 text-[#89919a]">Nenhum serviço no catálogo</p>
                            ) : (
                              catalogServices.map((s) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  className="w-full text-left px-3 py-1.5 hover:bg-[#e8f3ff] text-[#1d2d3e]"
                                  onClick={() => handleSelectPredefinedService(s.id)}
                                >
                                  {s.title || s.name || s.code || s.id}
                                </button>
                              ))
                            )}
                          </div>
                          <button
                            type="button"
                            className="w-full text-left px-3 py-2 hover:bg-[#f5f6f7] font-semibold text-[var(--sap-brand,#0070f2)] flex items-center gap-1"
                            onClick={() => {
                              setShowServiceMenu(false);
                              handleAddItem('service');
                            }}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Item de serviço (manual)
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                  <span className="text-[10px] text-[#6a6d70]">+ contrato · + catálogo · + item</span>
                </div>

                {/* 3. Detalhamento — orientação */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[#6a6d70] w-16 shrink-0">3. Detalhe</span>
                  <span className="text-[11px] text-[#556b82]">
                    Abra o serviço na lista (ícone lápis) e use <strong>+ Adicionar lançamento</strong> no detalhamento.
                  </span>
                
              {showNewTagFor === -1 && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--sap-brand,#0070f2)]/30 bg-[#e8f3ff] p-2">
                  <span className="text-[10px] font-bold text-[var(--sap-brand,#0070f2)]">Novo TAG</span>
                  <input
                    value={newTagCode}
                    onChange={(e) => setNewTagCode(e.target.value)}
                    placeholder="Código TAG"
                    className="border rounded px-2 py-1 text-xs font-mono w-28"
                  />
                  <input
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    placeholder="Descrição da TAG"
                    className="border rounded px-2 py-1 text-xs flex-1 min-w-[140px]"
                  />
                  <button
                    type="button"
                    onClick={() => saveInlineEquipment(-1)}
                    className="bg-[var(--sap-brand,#0070f2)] text-white rounded px-3 py-1 text-xs font-bold"
                  >
                    Salvar TAG
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewTagFor(null)}
                    className="text-xs text-[#6a6d70] px-2 py-1 hover:underline"
                  >
                    Cancelar
                  </button>
                </div>
              )}
</div>
              </div>
            </div>

            <p className="text-[10px] text-[#6a6d70]">
              Hierarquia: <span className="font-mono text-[#6a6d70]">TAG → Serviço (preço unit.) → Lançamentos</span>
              {' '}· Total do item = soma dos lançamentos · cada lançamento: Qtd Tot. = Comp. × Ø × Qtd × Fator
            </p>
            
            <div className="overflow-x-auto rounded-lg border border-[#d9dde1] bg-white shadow-sm">
              <table className="w-full text-left text-xs [&_td]:!py-0 [&_th]:!py-0 [&_tr]:!border-0 border-collapse">
                <thead className="bg-[#eff1f2] text-[#556b82]">
                  <tr>
                    <th className="py-2 px-2 font-semibold text-center w-12">Item</th>
                    <th className="py-2 px-2 font-semibold min-w-[220px]">TAG / Serviço / Lançamentos</th>
                    <th className="py-2 px-2 font-semibold text-right">Comp.</th>
                    <th className="py-2 px-2 font-semibold text-right">Ø/Alt.</th>
                    <th className="py-2 px-2 font-semibold text-right">Qtd</th>
                    <th className="py-2 px-2 font-semibold text-right">Fator</th>
                    <th className="py-2 px-2 font-semibold text-right">Qtd tot.</th>
                    <th className="py-2 px-2 font-semibold">Un</th>
                    <th className="py-2 px-2 font-semibold text-right">Preço</th>
                    <th className="py-2 px-2 font-semibold text-right">Total</th>
                    <th className="py-2 px-2 font-semibold text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e7e7e7]">
                  {items.length === 0 ? (
                    <tr><td colSpan={11} className="py-8 text-center text-[#6a6d70]">Nenhum serviço. Adicione pelo catálogo ou botão +.</td></tr>
                  ) : items.map((it, idx) => (
                    <React.Fragment key={it.id || idx}>
                      <tr className={editingItemIndex === idx ? 'bg-[#e8f3ff]' : 'hover:bg-[#ebf8ff]'} style={{ height: 'auto' }}>
                        <td className="px-2 text-center font-mono text-[#32363a] align-top" style={{ paddingTop: 2, paddingBottom: 2 }}>{hierarchyMeta.svcNum.get(idx) || String(idx + 1)}</td>
                        <td className="px-2 align-top" style={{ paddingTop: 2, paddingBottom: 2 }}>
                          <div className="leading-tight">
                            {hierarchyMeta.firstInTag.has(idx) && (
                              <div className="font-mono font-bold text-[var(--sap-brand,#0070f2)] text-[11px] mb-0.5">
                                <span className="text-[#6a6d70] font-semibold mr-1">{hierarchyMeta.tagNum.get(idx)}</span>
                                {[it.equipmentTag, it.equipmentName].filter(Boolean).join(' — ') || '— TAG'}
                              </div>
                            )}
                            <div className="text-[11px] text-[#32363a] pl-0">
                              <span className="font-mono text-[#6a6d70] mr-1">{hierarchyMeta.svcNum.get(idx)}</span>
                              {(it.clientPriceCode ? `[${it.clientPriceCode}] ` : '') + (it.serviceName || it.description || '—')}
                            </div>
                            {(it.launchAssets || []).length > 0 && (
                              <ul className="mt-0.5 pl-2 text-[10px] text-[#6a6d70] list-none space-y-0.5">
                                {(it.launchAssets || []).map((la: any, j: number) => (
                                  <li key={la.id || j}>
                                    <span className="font-mono mr-1">{hierarchyMeta.svcNum.get(idx)}.{j + 1}</span>
                                    <span className="font-mono">{la.code}</span>
                                    {la.name ? <> — {la.name}</> : null}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </td>
                        <td className="px-2 text-right font-mono text-[#89919a] align-top">—</td>
                        <td className="px-2 text-right font-mono text-[#89919a] align-top">—</td>
                        <td className="px-2 text-right font-mono text-[#89919a] align-top">—</td>
                        <td className="px-2 text-right font-mono text-[#89919a] align-top">—</td>
                        <td className="px-2 text-right font-mono font-semibold text-[#32363a] align-top">
                          {(
                            Number(it.totalQuantity) ||
                            (it.launchAssets || []).reduce((s: number, la: any) => s + (Number(la.totalQuantity) || 0), 0)
                          ).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                        </td>
                        <td className="px-2 text-[#89919a] align-top">{it.unit || '—'}</td>
                        <td className="px-2 text-right font-mono text-[#89919a] align-top">—</td>
                        <td className="px-2 text-right font-mono font-bold text-[var(--sap-brand,#0070f2)] align-top">{formatCurrency(Number(it.total) || 0)}</td>
                        <td className="px-2 text-center whitespace-nowrap">
                          <button type="button" title="Editar" onClick={() => (editingItemIndex === idx ? cancelEditItem() : startEditItem(idx))} className="p-1 text-[#0064d9] hover:bg-[#e8f3ff] rounded inline-flex"><Pencil className="h-3.5 w-3.5" /></button>
                          <button type="button" title="Excluir" onClick={() => { removeItem('service', idx); cancelEditItem(); }} className="p-1 text-[#d32f2f] hover:bg-red-50 rounded inline-flex"><Trash2 className="h-3.5 w-3.5" /></button>
                        </td>
                      </tr>
                      {editingItemIndex === idx && itemDraft && (
                        <tr className="bg-[#f5f6f7]"><td colSpan={11} className="p-2">
                          <div className="space-y-3">
                            <p className="text-[10px] text-[#6a6d70]">
                              Hierarquia: <strong>1. TAG</strong> → <strong>2. Serviço</strong> (preço unit.) → <strong>3. Lançamentos</strong> (cálculo). Total do item = soma dos lançamentos.
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                              <label className="text-[10px] font-semibold">1. TAG do cliente *
                                <select className="mt-0.5 w-full border rounded px-2 py-1.5 text-xs font-mono" value={itemDraft.equipmentId || ''} onChange={(e) => {
                                  const eqId = e.target.value;
                                  if (eqId === '__new__') { setShowNewTagFor(idx); return; }
                                  const eq = localEquipmentTags.find((x) => x.id === eqId);
                                  setItemDraft((prev) => prev ? {
                                    ...prev,
                                    equipmentId: eq?.id,
                                    equipmentTag: eq?.tag,
                                    equipmentName: eq?.name,
                                  } : prev);
                                }}>
                                  <option value="">1. Selecione o TAG...</option>
                                  {localEquipmentTags
                                    .filter((e) => !clientId || e.clientId === clientId)
                                    .map((e) => (
                                      <option key={e.id} value={e.id}>{e.tag} — {e.name}</option>
                                    ))}
                                  <option value="__new__">+ Novo TAG</option>
                                </select>
                              </label>
                              <label className="text-[10px] font-semibold">2. Serviço *
                                <select className="mt-0.5 w-full border rounded px-2 py-1.5 text-xs" value={itemDraft.serviceId || ''} onChange={(e) => {
                                  const sid = e.target.value;
                                  const srv = services.find((s) => s.id === sid);
                                  if (!srv) {
                                    setItemDraft((prev) => prev ? { ...prev, serviceId: undefined } : prev);
                                    return;
                                  }
                                  const label = (srv.title || srv.name || srv.description || '').trim();
                                  const price = Number(srv.defaultPrice ?? srv.unitPrice ?? 0) || 0;
                                  const cost = Number(srv.estimatedCost ?? srv.costPrice ?? srv.unitCost ?? 0) || 0;
                                  const factor = Number(srv.criterionFactor) > 0 ? Number(srv.criterionFactor) : 1;
                                  setItemDraft((prev) => {
                                    if (!prev) return prev;
                                    const up = price;
                                    const base = up > 0 ? up : cost;
                                    const launches = (prev.launchAssets || []).map((la) => calcLaunchLine(la, base));
                                    const launchesSum = launches.reduce((s, la) => s + (Number(la.total) || 0), 0);
                                    return {
                                      ...prev,
                                      serviceId: srv.id,
                                      description: label,
                                      unit: srv.unit || prev.unit || 'un',
                                      unitPrice: up,
                                      unitCost: Number(srv.estimatedCost ?? srv.costPrice ?? srv.unitCost ?? 0) || 0,
                                      marginPercent: serviceGrossMarginPercent(srv),
                                      criterionFactor: factor,
                                      clientPriceCode: (srv as any).clientPriceCode || prev.clientPriceCode,
                                      launchAssets: launches,
                                      launchesSubtotal: Math.round(launchesSum * 100) / 100,
                                      total: Math.round(launchesSum * 100) / 100,
                                      totalQuantity: Math.round(launches.reduce((s, la) => s + (Number(la.totalQuantity) || 0), 0) * 10000) / 10000,
                                      serviceTotal: 0,
                                    };
                                  });
                                }}>
                                  <option value="">2. Selecione o serviço...</option>
                                  {services.map((s) => {
                                    const label = s.title || s.name || s.code || s.id;
                                    const price = Number(s.defaultPrice ?? s.unitPrice ?? 0) || 0;
                                    return (
                                      <option key={s.id} value={s.id}>
                                        {label}{price ? ` — ${price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}` : ''}
                                      </option>
                                    );
                                  })}
                                </select>
                              </label>
                              <label className="text-[10px] font-semibold">Preço unit. (do serviço)
                                <input type="number" step="0.01" className="mt-0.5 w-full border rounded px-2 py-1.5 text-xs font-mono text-right" value={itemDraft.unitPrice ?? ''} onChange={(e) => {
                                  const up = parseFloat(e.target.value) || 0;
                                  setItemDraft((prev) => {
                                    if (!prev) return prev;
                                    const unitCost = Number(prev.unitCost) || 0;
                                    const base = up > 0 ? up : unitCost;
                                    const launches = (prev.launchAssets || []).map((la) => calcLaunchLine(la, base));
                                    const launchesSum = launches.reduce((s, la) => s + (Number(la.total) || 0), 0);
                                    const marginPct = Number(prev.marginPercent) || 0;
                                    return {
                                      ...prev,
                                      unitPrice: up,
                                      launchAssets: launches,
                                      launchesSubtotal: Math.round(launchesSum * 100) / 100,
                                      total: Math.round(launchesSum * 100) / 100,
                                      totalQuantity: Math.round(launches.reduce((s, la) => s + (Number(la.totalQuantity) || 0), 0) * 10000) / 10000,
                                      serviceTotal: 0,
                                    };
                                  });
                                }} />
                              </label>
                              <label className="text-[10px] font-semibold">Margem Bruta %
                                <input type="number" step="0.01" className="mt-0.5 w-full border rounded px-2 py-1.5 text-xs font-mono text-right" value={itemDraft.marginPercent ?? 0} onChange={(e) => {
                                  const marginPct = parseFloat(e.target.value) || 0;
                                  setItemDraft((prev) => {
                                    if (!prev) return prev;
                                    const unitCost = Number(prev.unitCost) || 0;
                                    const unitPrice = Number(prev.unitPrice) || 0;
                                    const base = unitPrice > 0 ? unitPrice : unitCost;
                                    const launches = (prev.launchAssets || []).map((la) => calcLaunchLine(la, base));
                                    const launchesSum = launches.reduce((s, la) => s + (Number(la.total) || 0), 0);
                                    return {
                                      ...prev,
                                      marginPercent: marginPct,
                                      launchAssets: launches,
                                      launchesSubtotal: Math.round(launchesSum * 100) / 100,
                                      total: Math.round(launchesSum * 100) / 100,
                                      serviceTotal: 0,
                                    };
                                  });
                                }} />
                              </label>
                            </div>
                            <label className="text-[10px] block">Descrição do serviço
                              <input className="mt-0.5 w-full border rounded px-2 py-1 text-xs" value={itemDraft.description || ''} onChange={(e) => patchItemDraft('description', e.target.value)} />
                            </label>
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-[10px] font-semibold text-[#6a6d70]">
                                  3. Detalhamento do serviço (1.1.1 …) — Qtd Tot. = Comp. × Ø × Qtd × Fator · Total = Qtd Tot. × preço do serviço
                                </p>
                                <button
                                  type="button"
                                  className="text-[10px] font-bold text-[var(--sap-brand,#0070f2)] hover:underline disabled:opacity-40"
                                  disabled={!itemDraft.equipmentId || !itemDraft.serviceId}
                                  title={!itemDraft.equipmentId || !itemDraft.serviceId ? 'Selecione TAG e Serviço antes' : ''}
                                  onClick={() => {
                                    setItemDraft((prev) => {
                                      if (!prev) return prev;
                                      const list = [...(prev.launchAssets || [])];
                                      const unitCost = Number(prev.unitCost) || 0;
                                      const unitPrice = Number(prev.unitPrice) || 0;
                                      const base = unitPrice > 0 ? unitPrice : unitCost;
                                      list.push(calcLaunchLine({
                                        id: `la_${Date.now()}_${list.length}`,
                                        code: '',
                                        name: '',
                                        assetType: 'equipment',
                                        length: 0,
                                        heightDiameter: 0,
                                        quantity: 1,
                                        criterionFactor: 1,
                                        unit: prev.unit || 'un',
                                      }, base));
                                      const launchesSum = list.reduce((s, la) => s + (Number(la.total) || 0), 0);
                                      const marginPct = Number(prev.marginPercent) || 0;
                                      return {
                                        ...prev,
                                        launchAssets: list,
                                        launchesSubtotal: Math.round(launchesSum * 100) / 100,
                                        total: Math.round(launchesSum * 100) / 100,
                                        totalQuantity: Math.round(list.reduce((s, la) => s + (Number(la.totalQuantity) || 0), 0) * 10000) / 10000,
                                        serviceTotal: 0,
                                      };
                                    });
                                  }}
                                >
                                  + Adicionar lançamento
                                </button>
                              </div>
{(itemDraft.launchAssets || []).length === 0 ? (
                                <p className="text-[10px] text-[#89919a]">Nenhum lançamento. Use &quot;+ Adicionar lançamento&quot;.</p>
                              ) : (
                                <div className="space-y-1.5 border rounded p-2 bg-white">
                                  <div className="overflow-x-auto">
                                    <div className="min-w-[720px] space-y-1.5">
                                      <div className="grid grid-cols-12 gap-1 text-[9px] font-semibold text-[#6a6d70] px-0.5">
                                        <span className="col-span-1">Tipo</span>
                                        <span className="col-span-1">Cód.</span>
                                        <span className="col-span-2">Nome</span>
                                        <span className="col-span-1 text-right">Comp.</span>
                                        <span className="col-span-1 text-right">Ø/Alt.</span>
                                        <span className="col-span-1 text-right">Qtd</span>
                                        <span className="col-span-1 text-right">Fator</span>
                                        <span className="col-span-1 text-right">Qtd Tot.</span>
                                        <span className="col-span-1 text-right">Preço</span>
                                        <span className="col-span-1 text-right">Total R$</span>
                                        <span className="col-span-1" />
                                      </div>
                                      {(itemDraft.launchAssets || []).map((la, li) => {
                                        const up = Number(itemDraft.unitPrice) || 0;
                                        const calc = calcLaunchLine(la, up);
                                        return (
                                          <div key={la.id || li} className="grid grid-cols-12 gap-1 items-center">
                                            <select
                                              className="col-span-1 rounded border px-0.5 py-1 text-[10px]"
                                              value={la.assetType || 'equipment'}
                                              onChange={(e) => {
                                                const v = e.target.value as 'equipment' | 'item' | 'labor';
                                                setItemDraft((prev) => {
                                                  if (!prev) return prev;
                                                  const list = [...(prev.launchAssets || [])];
                                                  list[li] = { ...list[li], assetType: v };
                                                  return { ...prev, launchAssets: list };
                                                });
                                              }}
                                            >
                                              <option value="equipment">Equip.</option>
                                              <option value="item">Item</option>
                                              <option value="labor">MO</option>
                                            </select>
                                            <input
                                              className="col-span-1 rounded border px-0.5 py-1 text-[10px] font-mono uppercase"
                                              placeholder="Cód."
                                              value={la.code || ''}
                                              onChange={(e) => {
                                                const v = e.target.value;
                                                setItemDraft((prev) => {
                                                  if (!prev) return prev;
                                                  const list = [...(prev.launchAssets || [])];
                                                  list[li] = { ...list[li], code: v };
                                                  return { ...prev, launchAssets: list };
                                                });
                                              }}
                                            />
                                            <input
                                              className="col-span-2 rounded border px-0.5 py-1 text-[10px]"
                                              placeholder="Nome"
                                              value={la.name || ''}
                                              onChange={(e) => {
                                                const v = e.target.value;
                                                setItemDraft((prev) => {
                                                  if (!prev) return prev;
                                                  const list = [...(prev.launchAssets || [])];
                                                  list[li] = { ...list[li], name: v };
                                                  return { ...prev, launchAssets: list };
                                                });
                                              }}
                                            />
                                            <input
                                              type="number"
                                              step="any"
                                              className="col-span-1 rounded border px-0.5 py-1 text-[10px] font-mono text-right"
                                              value={la.length ?? ''}
                                              onChange={(e) => {
                                                const v = parseFloat(e.target.value) || 0;
                                                setItemDraft((prev) => {
                                                  if (!prev) return prev;
                                                  const list = [...(prev.launchAssets || [])];
                                                  list[li] = calcLaunchLine({ ...list[li], length: v }, Number(prev.unitPrice) || 0);
                                                  return { ...prev, launchAssets: list };
                                                });
                                              }}
                                            />
                                            <input
                                              type="number"
                                              step="any"
                                              className="col-span-1 rounded border px-0.5 py-1 text-[10px] font-mono text-right"
                                              value={la.heightDiameter ?? ''}
                                              onChange={(e) => {
                                                const v = parseFloat(e.target.value) || 0;
                                                setItemDraft((prev) => {
                                                  if (!prev) return prev;
                                                  const list = [...(prev.launchAssets || [])];
                                                  list[li] = calcLaunchLine({ ...list[li], heightDiameter: v }, Number(prev.unitPrice) || 0);
                                                  return { ...prev, launchAssets: list };
                                                });
                                              }}
                                            />
                                            <input
                                              type="number"
                                              step="any"
                                              className="col-span-1 rounded border px-0.5 py-1 text-[10px] font-mono text-right"
                                              value={la.quantity ?? ''}
                                              onChange={(e) => {
                                                const v = parseFloat(e.target.value) || 0;
                                                setItemDraft((prev) => {
                                                  if (!prev) return prev;
                                                  const list = [...(prev.launchAssets || [])];
                                                  list[li] = calcLaunchLine({ ...list[li], quantity: v }, Number(prev.unitPrice) || 0);
                                                  return { ...prev, launchAssets: list };
                                                });
                                              }}
                                            />
                                            <input
                                              type="number"
                                              step="any"
                                              className="col-span-1 rounded border px-0.5 py-1 text-[10px] font-mono text-right"
                                              value={la.criterionFactor ?? 1}
                                              onChange={(e) => {
                                                const v = parseFloat(e.target.value) || 1;
                                                setItemDraft((prev) => {
                                                  if (!prev) return prev;
                                                  const list = [...(prev.launchAssets || [])];
                                                  list[li] = calcLaunchLine({ ...list[li], criterionFactor: v }, Number(prev.unitPrice) || 0);
                                                  return { ...prev, launchAssets: list };
                                                });
                                              }}
                                            />
                                            <div className="col-span-1 text-[10px] font-mono text-right font-semibold">
                                              {(calc.totalQuantity || 0).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                                            </div>
                                            <div className="col-span-1 text-[10px] font-mono text-right text-[#6a6d70]" title="Preço unit. do serviço">
                                              {up.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                            </div>
                                            <div className="col-span-1 text-[10px] font-mono text-right font-semibold text-[var(--sap-brand,#0070f2)]">
                                              {(calc.total || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                            </div>
                                            <button
                                              type="button"
                                              className="col-span-1 text-[#d32f2f] text-[10px] font-bold"
                                              title="Remover"
                                              onClick={() => {
                                                setItemDraft((prev) => {
                                                  if (!prev) return prev;
                                                  const list = [...(prev.launchAssets || [])];
                                                  list.splice(li, 1);
                                                  return { ...prev, launchAssets: list };
                                                });
                                              }}
                                            >
                                              ×
                                            </button>
                                          </div>
                                        );
                                      })}
                                      {(() => {
                                        const unitCost = Number(itemDraft.unitCost) || 0;
                                        const unitPrice = Number(itemDraft.unitPrice) || 0;
                                        const base = unitPrice > 0 ? unitPrice : unitCost;
                                        const sumL = (itemDraft.launchAssets || []).reduce(
                                          (s, la) => s + (Number(calcLaunchLine(la, base).total) || 0),
                                          0
                                        );
                                        const marginPct = Number(itemDraft.marginPercent) || 0;
                                        return (
                                          <div className="flex flex-wrap justify-end gap-3 text-[10px] pt-1 border-t border-[#e7e7e7] mt-1">
                                            <span>
                                              Margem Bruta (catálogo): <strong>{marginPct}%</strong>
                                            </span>
                                            <span>
                                              Total serviço (soma lançamentos):{' '}
                                              <strong className="text-[var(--sap-brand,#0070f2)]">
                                                {sumL.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                              </strong>
                                            </span>
                                          </div>
                                        );
                                      })()}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          {showNewTagFor === idx && (
                            <div className="mt-2 flex flex-wrap gap-2 items-end">
                              <input value={newTagCode} onChange={(e) => setNewTagCode(e.target.value)} placeholder="TAG" className="border rounded px-2 py-1 text-xs font-mono" />
                              <input value={newTagName} onChange={(e) => setNewTagName(e.target.value)} placeholder="Nome" className="border rounded px-2 py-1 text-xs flex-1 min-w-[120px]" />
                              <button type="button" onClick={() => saveInlineEquipment(idx)} className="bg-[var(--sap-brand,#0070f2)] text-white rounded px-3 py-1 text-xs font-bold">Salvar TAG</button>
                              <button type="button" onClick={() => setShowNewTagFor(null)} className="text-xs text-[#6a6d70]">Cancelar</button>
                            </div>
                          )}
                          <div className="mt-2 flex items-center justify-end gap-2">
                            <button type="button" onClick={cancelEditItem} className="px-3 py-1.5 text-xs font-semibold text-[#0064d9]">Cancelar</button>
                            <button type="button" onClick={commitItemDraft} className="px-4 py-1.5 text-xs font-bold text-white bg-[var(--sap-brand,#0070f2)] rounded hover:bg-[#0064d9]">Salvar item</button>
                          </div>
                          </div>
                        </td></tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          )}

          {formTab === 'materiais' && (
          <div className="sap-form-section space-y-3">
          {/* Materials Section */}
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[var(--sap-text-title,#1d2d3e)]">Materiais Inclusos (Opcional)</h3>
                <p className="text-xs text-[#6a6d70]">Busque no catálogo (Materiais / Insumos) ou adicione livremente</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {catalogMaterials.length > 0 ? (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        bindCatalogMaterial(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="rounded-lg border border-[#d9dde1] bg-white px-2 py-1.5 text-xs text-[#1d2d3e] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none max-w-[160px] sm:max-w-[200px] truncate"
                  >
                    <option value="">+ Material do catálogo...</option>
                    {catalogMaterials.map((m) => {
                      const label = m.title || m.name || 'Material';
                      const price = Number(m.defaultPrice ?? m.unitPrice ?? 0) || 0;
                      return (
                        <option key={m.id} value={m.id}>
                          {(m.code ? `${m.code} · ` : '') + label} — {price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}/{m.unit || 'un'}
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <span className="text-[10px] text-[#6a6d70]">Cadastre materiais no Catálogo (tipo Material)</span>
                )}
              <button
                type="button"
                onClick={() => handleAddItem('material')}
                className="flex items-center gap-1 rounded-lg border border-[#d9dde1] bg-[#f5f6f7] px-2.5 py-1.5 text-xs font-medium text-[#556b82] hover:bg-[#eaecee] hover:text-[#1d2d3e] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Material
              </button>
              </div>
            </div>

            
            <div className="overflow-x-auto rounded-lg border border-[#d9dde1] bg-white shadow-sm">
              <table className="w-full text-left text-xs [&_td]:!py-0 [&_th]:!py-0 [&_tr]:!border-0 border-collapse">
                <thead className="bg-[#eff1f2] text-[#556b82]">
                  <tr>
                    <th className="py-2 px-2 font-semibold">Descrição</th>
                    <th className="py-2 px-2 font-semibold text-right">Qtd</th>
                    <th className="py-2 px-2 font-semibold">Un</th>
                    <th className="py-2 px-2 font-semibold text-right">Preço</th>
                    <th className="py-2 px-2 font-semibold text-right">Total</th>
                    <th className="py-2 px-2 font-semibold text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e7e7e7]">
                  {materials.length === 0 ? (
                    <tr><td colSpan={6} className="py-8 text-center text-[#6a6d70]">Nenhum material.</td></tr>
                  ) : materials.map((mat, idx) => (
                    <React.Fragment key={mat.id || idx}>
                      <tr className={editingMaterialIndex === idx ? 'bg-[#e8f3ff]' : 'hover:bg-[#ebf8ff]'}>
                        <td className="px-2">{mat.description || '—'}</td>
                        <td className="px-2 text-right font-mono">{mat.quantity ?? '—'}</td>
                        <td className="px-2">{mat.unit || '—'}</td>
                        <td className="px-2 text-right font-mono">{formatCurrency(Number(mat.unitPrice) || 0)}</td>
                        <td className="px-2 text-right font-mono font-bold text-[var(--sap-brand,#0070f2)]">{formatCurrency(Number(mat.total) || 0)}</td>
                        <td className="px-2 text-center whitespace-nowrap">
                          <button type="button" onClick={() => (editingMaterialIndex === idx ? cancelEditMaterial() : startEditMaterial(idx))} className="p-1 text-[#0064d9] hover:bg-[#e8f3ff] rounded inline-flex" title="Editar"><Pencil className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => { removeItem('material', idx); cancelEditMaterial(); }} className="p-1 text-[#d32f2f] hover:bg-red-50 rounded inline-flex" title="Excluir"><Trash2 className="h-3.5 w-3.5" /></button>
                        </td>
                      </tr>
                      {editingMaterialIndex === idx && materialDraft && (
                        <tr className="bg-[#f5f6f7]"><td colSpan={6} className="p-2">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                            <label className="text-[10px] col-span-2">Descrição<input className="mt-0.5 w-full border rounded px-2 py-1 text-xs" value={materialDraft.description || ''} onChange={(e) => patchMaterialDraft('description', e.target.value)} /></label>
                            <label className="text-[10px]">Qtd<input type="number" step="any" className="mt-0.5 w-full border rounded px-2 py-1 text-xs font-mono text-right" value={materialDraft.quantity ?? ''} onChange={(e) => patchMaterialDraft('quantity', parseFloat(e.target.value) || 0)} /></label>
                            <label className="text-[10px]">Un<input className="mt-0.5 w-full border rounded px-2 py-1 text-xs" value={materialDraft.unit || ''} onChange={(e) => patchMaterialDraft('unit', e.target.value)} /></label>
                            <label className="text-[10px]">Preço<input type="number" step="0.01" className="mt-0.5 w-full border rounded px-2 py-1 text-xs font-mono text-right" value={materialDraft.unitPrice ?? ''} onChange={(e) => patchMaterialDraft('unitPrice', parseFloat(e.target.value) || 0)} /></label>
                          </div>
                          <div className="mt-2 flex items-center justify-end gap-2">
                            <button type="button" onClick={cancelEditMaterial} className="px-3 py-1.5 text-xs font-semibold text-[#0064d9]">Cancelar</button>
                            <button type="button" onClick={commitMaterialDraft} className="px-4 py-1.5 text-xs font-bold text-white bg-[var(--sap-brand,#0070f2)] rounded hover:bg-[#0064d9]">Salvar item</button>
                          </div>
                        </td></tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
          )}

          {formTab === 'condicoes' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white border border-[#d9dde1] rounded-lg p-4">
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#556b82]">Condições de Pagamento</label>
                  <input
                    type="text"
                    value={paymentTerms}
                    onChange={(e) => setPaymentTerms(e.target.value)}
                    placeholder="Ex: 50% de entrada + 50% após entrega"
                    className="w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#32363a] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#556b82]">Prazo de Execução (Dias Úteis)</label>
                  <input
                    type="number"
                    min="1"
                    value={executionDays}
                    onChange={(e) => setExecutionDays(parseInt(e.target.value) || 1)}
                    className="w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#32363a] font-mono focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#556b82]">Observações da Proposta</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Informações técnicas adicionais, horários de atendimento..."
                    className="w-full rounded-lg border border-[#d9dde1] bg-white p-2.5 text-xs text-[#32363a] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                  />
                </div>
              </div>
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#556b82]">Termos de Garantia</label>
                  <textarea
                    rows={3}
                    value={warrantyTerms}
                    onChange={(e) => setWarrantyTerms(e.target.value)}
                    className="w-full rounded-lg border border-[#d9dde1] bg-white p-2.5 text-xs text-[#32363a] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#556b82]">Desconto Comercial Especial (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={discount}
                    onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                    placeholder="0,00"
                    className="w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#32363a] font-mono focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
          )}

          {formTab === 'tecnica' && (
          <div className="sap-form-section space-y-3">
          {/* Proposta Técnica — campos editáveis */}
            <div>
              <h3 className="text-sm font-semibold text-sky-300">Proposta Técnica</h3>
              <p className="text-xs text-[#6a6d70]">
                Textos editáveis que alimentam o documento de Proposta Técnica (além da proposta comercial).
              </p>
            </div>

            {([
              ['Objetivo', techObjective, setTechObjective],
              ['Escopo técnico', techScope, setTechScope],
              ['Metodologia de execução', techMethodology, setTechMethodology],
              ['Normas e padrões', techStandards, setTechStandards],
              ['Especificação de materiais', techMaterials, setTechMaterials],
              ['Segurança e meio ambiente (HSE)', techSafety, setTechSafety],
              ['Controle de qualidade e inspeção', techQuality, setTechQuality],
              ['Equipamentos e ferramentas', techEquipment, setTechEquipment],
              ['Premissas', techPremises, setTechPremises],
              ['Exclusões', techExclusions, setTechExclusions],
              ['Equipe técnica', techTeam, setTechTeam],
              ['Cronograma / prazo técnico', techSchedule, setTechSchedule],
            ] as const).map(([label, value, setter]) => (
              <div key={label} className="space-y-1">
                <label className="text-xs font-medium text-[#556b82]">{label}</label>
                <textarea
                  rows={label === 'Metodologia de execução' ? 4 : 2}
                  value={value}
                  onChange={(e) => (setter as (v: string) => void)(e.target.value)}
                  className="w-full rounded-lg border border-[#d9dde1] bg-white p-2.5 text-xs text-[#1d2d3e] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                />
              </div>
            ))}

            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-sky-300/90">Detalhamento técnico por serviço (editável)</h4>
              {techServiceDetails.length === 0 ? (
                <p className="text-[11px] text-[#6a6d70]">Adicione serviços na proposta comercial para editar o detalhe técnico de cada item.</p>
              ) : (
                techServiceDetails.map((d, idx) => (
                  <div key={d.id} className="rounded-lg border border-[#d9dde1] bg-[#f5f6f7] p-3 space-y-2">
                    <p className="text-xs font-medium text-[#32363a]">
                      {(d.equipmentTag || d.equipmentName) ? (
                        <span className="font-mono font-bold text-[var(--sap-brand,#0070f2)] mr-1">
                          {[d.equipmentTag, d.equipmentName].filter(Boolean).join(' — ')}
                        </span>
                      ) : null}
                      <span>{d.description || `Item ${idx + 1}`}</span>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[10px] text-[#6a6d70] uppercase">Especificação técnica</label>
                        <textarea
                          rows={2}
                          value={d.technicalSpec || ''}
                          onChange={(e) => updateTechDetail(idx, 'technicalSpec', e.target.value)}
                          placeholder="Ex.: Lã de rocha 80 kg/m³, barreira de vapor..."
                          className="w-full rounded border border-[#d9dde1] bg-white px-2 py-1.5 text-xs text-[#1d2d3e] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[10px] text-[#6a6d70] uppercase">Método de aplicação</label>
                        <textarea
                          rows={2}
                          value={d.applicationMethod || ''}
                          onChange={(e) => updateTechDetail(idx, 'applicationMethod', e.target.value)}
                          placeholder="Ex.: Aplicação em meias-cana, fixação com arame, jacketing..."
                          className="w-full rounded border border-[#d9dde1] bg-white px-2 py-1.5 text-xs text-[#1d2d3e] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-[#6a6d70] uppercase">Espessura</label>
                        <input
                          value={d.thickness || ''}
                          onChange={(e) => updateTechDetail(idx, 'thickness', e.target.value)}
                          placeholder="Ex.: 50 mm"
                          className="w-full rounded border border-[#d9dde1] bg-white px-2 py-1.5 text-xs text-[#1d2d3e] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-[#6a6d70] uppercase">Acabamento</label>
                        <input
                          value={d.finish || ''}
                          onChange={(e) => updateTechDetail(idx, 'finish', e.target.value)}
                          placeholder="Ex.: Alumínio 0,5 mm"
                          className="w-full rounded border border-[#d9dde1] bg-white px-2 py-1.5 text-xs text-[#1d2d3e] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-[#6a6d70] uppercase">Densidade</label>
                        <input
                          value={d.density || ''}
                          onChange={(e) => updateTechDetail(idx, 'density', e.target.value)}
                          placeholder="Ex.: 80 kg/m³"
                          className="w-full rounded border border-[#d9dde1] bg-white px-2 py-1.5 text-xs text-[#1d2d3e] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-[#6a6d70] uppercase">Temperatura de operação</label>
                        <input
                          value={d.operatingTemp || ''}
                          onChange={(e) => updateTechDetail(idx, 'operatingTemp', e.target.value)}
                          placeholder="Ex.: até 450 °C"
                          className="w-full rounded border border-[#d9dde1] bg-white px-2 py-1.5 text-xs text-[#1d2d3e] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[10px] text-[#6a6d70] uppercase">Normas do item</label>
                        <input
                          value={d.norms || ''}
                          onChange={(e) => updateTechDetail(idx, 'norms', e.target.value)}
                          placeholder="Normas específicas deste serviço"
                          className="w-full rounded border border-[#d9dde1] bg-white px-2 py-1.5 text-xs text-[#1d2d3e] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[10px] text-[#6a6d70] uppercase">Observações técnicas do item</label>
                        <input
                          value={d.notes || ''}
                          onChange={(e) => updateTechDetail(idx, 'notes', e.target.value)}
                          className="w-full rounded border border-[#d9dde1] bg-white px-2 py-1.5 text-xs text-[#1d2d3e] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          )}

        </div>

          {/* Sticky footer SAP */}
          <div className="sap-form-footer bg-white border-t border-[#d9dde1] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-6 text-sm">
              <div>
                <span className="text-[10px] uppercase tracking-wide text-[#6a6d70]">Custo</span>
                <p className="font-mono font-semibold text-[#32363a]">{formatCurrency(totalCost)}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wide text-[#6a6d70]">Total</span>
                <p className="font-mono text-lg font-bold text-[var(--sap-brand,#0070f2)]">{formatCurrency(totalAmount)}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wide text-[#6a6d70]">Margem</span>
                <p className="font-mono font-semibold text-[#256f3a]">
                  {formatCurrency(estimatedProfit)} ({totalAmount > 0 ? Math.round((estimatedProfit / totalAmount) * 100) : 0}%)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onClose} className="sap-btn-cancel px-3 py-2 text-sm font-semibold text-[#0064d9]">
                Cancelar
              </button>
              <button type="submit" className="sap-btn-save rounded bg-[var(--sap-brand,#0070f2)] px-5 py-2 text-sm font-bold text-white hover:bg-[#0064d9]">
                Salvar
              </button>
            </div>
          </div>
      </form>
    </div>
  );
};