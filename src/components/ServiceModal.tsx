import React, { useState } from 'react';
import { ServiceItem } from '../types';
import { formatCurrency } from '../utils/formatters';

interface ServiceModalProps {
  service?: ServiceItem | null;
  onClose: () => void;
  onSave: (service: ServiceItem) => void;
}

const fieldCls =
  'w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#1d2d3e] placeholder-[#89919a] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none';
const labelCls = 'text-xs font-medium text-[#556b82]';

export const ServiceModal: React.FC<ServiceModalProps> = ({ service, onClose, onSave }) => {
  const isEditing = Boolean(service?.id);
  const [formTab, setFormTab] = useState<'geral' | 'preco' | 'tecnico'>('geral');
  const id = service?.id || `svc_${Date.now().toString(36)}`;

  const [title, setTitle] = useState(service?.title || service?.name || '');
  const [itemType, setItemType] = useState<'service' | 'material' | 'labor'>(
    (service?.itemType as any) || 'service',
  );
  const [category, setCategory] = useState(service?.category || 'Isolamento de Tubulações');
  const [unit, setUnit] = useState(service?.unit || 'm²');
  const [defaultPrice, setDefaultPrice] = useState<number>(service?.defaultPrice ?? service?.unitPrice ?? 150);
  const [estimatedCost, setEstimatedCost] = useState<number>(service?.estimatedCost ?? service?.costPrice ?? 60);
  const [criterionFactor, setCriterionFactor] = useState<number>(service?.criterionFactor ?? 1);
  const [description, setDescription] = useState(service?.description || '');

  const [technicalSpec, setTechnicalSpec] = useState((service as any)?.technicalSpec || '');
  const [applicationMethod, setApplicationMethod] = useState((service as any)?.applicationMethod || '');
  const [thickness, setThickness] = useState((service as any)?.thickness || '');
  const [finish, setFinish] = useState((service as any)?.finish || '');
  const [density, setDensity] = useState((service as any)?.density || '');
  const [operatingTemp, setOperatingTemp] = useState((service as any)?.operatingTemp || '');
  const [norms, setNorms] = useState((service as any)?.norms || '');
  const [technicalNotes, setTechnicalNotes] = useState((service as any)?.technicalNotes || '');

  const margin = defaultPrice - estimatedCost;
  const marginPercent = defaultPrice > 0 ? Math.round((margin / defaultPrice) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      id,
      title: title.trim(),
      name: title.trim(),
      category,
      itemType,
      unit,
      defaultPrice: Number(defaultPrice) || 0,
      estimatedCost: Number(estimatedCost) || 0,
      unitPrice: Number(defaultPrice) || 0,
      costPrice: Number(estimatedCost) || 0,
      criterionFactor: Number(criterionFactor) > 0 ? Number(criterionFactor) : 1,
      description,
      technicalSpec: technicalSpec.trim(),
      applicationMethod: applicationMethod.trim(),
      thickness: thickness.trim(),
      finish: finish.trim(),
      density: density.trim(),
      operatingTemp: operatingTemp.trim(),
      norms: norms.trim(),
      technicalNotes: technicalNotes.trim(),
      isActive: true,
    });
  };

  const tabs = [
    ['geral', 'Dados gerais'],
    ['preco', 'Preço e fator'],
    ['tecnico', 'Detalhamento técnico'],
  ] as const;

  return (
    <div className="sap-object-page w-full min-h-[calc(100vh-2.75rem)] bg-[#f5f6f7] flex flex-col">
      <div className="w-full flex flex-col flex-1 min-h-0">
        <div className="bg-white border-b border-[#d9dde1] px-4 sm:px-6 py-2 shrink-0 sticky top-0 z-30">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[#6a6d70] font-mono">
                {isEditing ? 'catálogo' : 'novo'} · {isEditing ? 'Alterar' : 'Incluir'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1d2d3e] tracking-tight">
                {isEditing ? 'Alterar Item do Catálogo' : 'Novo Item no Catálogo'}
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
          {tabs.map(([tid, tlab]) => (
            <button
              key={tid}
              type="button"
              onClick={() => setFormTab(tid)}
              className={`px-3 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
                formTab === tid
                  ? 'border-[var(--sap-brand,#0070f2)] text-[var(--sap-brand,#0070f2)]'
                  : 'border-transparent text-[#6a6d70]'
              }`}
            >
              {tlab}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="sap-form-body p-3 space-y-3 flex-1 overflow-y-auto">
          {formTab === 'geral' && (
            <div className="space-y-3">
              <div className="space-y-1">
                <label className={labelCls}>Nome / Título *</label>
                <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className={fieldCls} placeholder="Ex: Isolamento com Lã de Rocha em Tubulação" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className={labelCls}>Tipo no catálogo *</label>
                  <select
                    value={itemType}
                    onChange={(e) => {
                      const v = e.target.value as 'service' | 'material' | 'labor';
                      setItemType(v);
                      if (v === 'material') setCategory('Materiais e Insumos');
                      if (v === 'labor') {
                        setCategory('Mão de Obra');
                        setUnit('hh');
                      }
                    }}
                    className={fieldCls}
                  >
                    <option value="service">Serviço</option>
                    <option value="material">Material / Insumo</option>
                    <option value="labor">Mão de Obra</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Categoria</label>
                  <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} className={fieldCls} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Unidade</label>
                  <input type="text" value={unit} onChange={(e) => setUnit(e.target.value)} className={fieldCls} placeholder="m², m, un, hh..." />
                </div>
              </div>
              <div className="space-y-1">
                <label className={labelCls}>Descrição comercial</label>
                <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={fieldCls} placeholder="Resumo comercial do item..." />
              </div>
            </div>
          )}

          {formTab === 'preco' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className={labelCls}>Preço unitário padrão (R$)</label>
                  <input type="number" step="0.01" min="0" value={defaultPrice || ''} onChange={(e) => setDefaultPrice(parseFloat(e.target.value) || 0)} className={fieldCls + ' font-mono'} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Custo estimado (R$)</label>
                  <input type="number" step="0.01" min="0" value={estimatedCost || ''} onChange={(e) => setEstimatedCost(parseFloat(e.target.value) || 0)} className={fieldCls + ' font-mono'} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Fator de critério</label>
                  <input type="number" step="0.0001" min="0" value={criterionFactor || ''} onChange={(e) => setCriterionFactor(parseFloat(e.target.value) || 0)} className={fieldCls + ' font-mono'} />
                  <p className="text-[10px] text-[#6a6d70]">Total = Comprimento × Altura Ø × Qtd × Fator × Preço unit.</p>
                </div>
              </div>
              <div className="rounded-lg border border-[#d9dde1] bg-white p-3 text-xs">
                <span className="text-[#6a6d70]">Margem estimada: </span>
                <span className="font-mono font-semibold text-[#1d2d3e]">
                  {formatCurrency(margin)} ({marginPercent}%)
                </span>
              </div>
            </div>
          )}

          {formTab === 'tecnico' && (
            <div className="space-y-3">
              <p className="text-[11px] text-[#6a6d70]">
                Estes campos são carregados automaticamente na <strong>Proposta Técnica</strong> ao incluir o serviço no orçamento.
              </p>
              <div className="space-y-1">
                <label className={labelCls}>Especificação técnica</label>
                <textarea rows={2} value={technicalSpec} onChange={(e) => setTechnicalSpec(e.target.value)} className={fieldCls} placeholder="Material isolante, densidade, classe..." />
              </div>
              <div className="space-y-1">
                <label className={labelCls}>Método de aplicação</label>
                <textarea rows={2} value={applicationMethod} onChange={(e) => setApplicationMethod(e.target.value)} className={fieldCls} placeholder="Sequência executiva..." />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className={labelCls}>Espessura</label>
                  <input type="text" value={thickness} onChange={(e) => setThickness(e.target.value)} className={fieldCls} placeholder="Ex: 50 mm" />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Acabamento</label>
                  <input type="text" value={finish} onChange={(e) => setFinish(e.target.value)} className={fieldCls} placeholder="Ex: Alumínio corrugado" />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Densidade</label>
                  <input type="text" value={density} onChange={(e) => setDensity(e.target.value)} className={fieldCls} placeholder="Ex: 64 kg/m³" />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Temperatura de operação</label>
                  <input type="text" value={operatingTemp} onChange={(e) => setOperatingTemp(e.target.value)} className={fieldCls} placeholder="Ex: -40 °C a 650 °C" />
                </div>
              </div>
              <div className="space-y-1">
                <label className={labelCls}>Normas do item</label>
                <textarea rows={2} value={norms} onChange={(e) => setNorms(e.target.value)} className={fieldCls} placeholder="ABNT NBR, ASTM, ISO..." />
              </div>
              <div className="space-y-1">
                <label className={labelCls}>Observação técnica do item</label>
                <textarea rows={2} value={technicalNotes} onChange={(e) => setTechnicalNotes(e.target.value)} className={fieldCls} placeholder="Observações específicas do item..." />
              </div>
            </div>
          )}

          <div className="sap-form-footer">
            <button type="button" onClick={onClose} className="sap-btn-cancel">
              Cancelar
            </button>
            <button type="submit" className="sap-btn-save">
              Salvar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
