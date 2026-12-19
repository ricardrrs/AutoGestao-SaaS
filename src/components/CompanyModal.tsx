import React, { useState, useRef } from 'react';
import { Company } from '../types';
import { DEFAULT_LOGO_SVG } from '../services/storage';
import { X, Building2, Upload, Trash2, Image as ImageIcon } from 'lucide-react';

interface CompanyModalProps {
  company?: Company | null;
  onClose: () => void;
  onSave: (company: Company) => void;
}

const fieldCls =
  'w-full rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs text-[#1d2d3e] placeholder-[#89919a] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none';
const labelCls = 'text-xs font-medium text-[#556b82]';

const DEFAULT_PAYMENT =
  '50% de entrada + 50% na conclusão dos serviços via Pix ou boleto.';
const DEFAULT_WARRANTY =
  'Garantia de 12 meses sobre a execução e conformidade técnica conforme norma ABNT NBR 10697.';

export const CompanyModal: React.FC<CompanyModalProps> = ({ company, onClose, onSave }) => {
  const [formTab, setFormTab] = useState<'geral' | 'fiscal' | 'tecnico'>('geral');
  const [formData, setFormData] = useState<Partial<Company>>(() => {
    if (company) return { ...company };
    return {
      name: '',
      legalName: '',
      document: '',
      stateRegistration: '',
      municipalRegistration: '',
      phone: '',
      whatsapp: '',
      email: '',
      address: '',
      neighborhood: '',
      city: '',
      state: 'SP',
      zipCode: '',
      pixKey: '',
      logoUrl: DEFAULT_LOGO_SVG,
      defaultTerms: DEFAULT_WARRANTY,
      defaultPaymentTerms: DEFAULT_PAYMENT,
      defaultWarrantyTerms: DEFAULT_WARRANTY,
      defaultValidityDays: 15,
      defaultTechMethodology:
        '1) Mobilização e análise de risco\n2) Preparação e limpeza da superfície\n3) Aplicação do isolante conforme espessura especificada\n4) Instalação de barreiras e acabamento (jacketing)\n5) Inspeção final e liberação',
      defaultTechMaterials: '',
      defaultTechEquipment:
        'Ferramentas manuais e elétricas adequadas; andaimes/plataformas conforme necessidade da obra; equipamentos de medição (trena, paquímetro).',
      defaultTechPremises:
        'Acesso liberado às frentes de serviço; energia e utilidades disponíveis; isolamentos a quente/frio conforme condições informadas pelo cliente; liberação de PT.',
      defaultTechExclusions:
        'Serviços não discriminados na proposta comercial; fornecimento de energia/utilidades; andaimes estruturais de grande porte quando não cotados; intervenções em equipamentos energizados sem PT.',
      defaultTechTeam:
        'Equipe composta por encarregado, isoladores e ajudantes dimensionada conforme cronograma e volume de serviço.',
      defaultTechSchedule: '',
      defaultTechQuality:
        'Inspeção dimensional e visual; verificação de espessura e continuidade do isolante; registro fotográfico quando solicitado; eventual termografia sob acordo contratual.',
      defaultTechSafety: 'NR-06, NR-18, NR-35 e procedimentos internos de SST aplicáveis.',
      isDefault: false,
      isActive: true,
    };
  });

  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const set = (patch: Partial<Company>) => setFormData((prev) => ({ ...prev, ...patch }));

  const processLogoFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setLogoError('Selecione uma imagem válida (PNG, JPEG, SVG ou WebP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setLogoError('Logotipo no máximo 4MB.');
      return;
    }
    setLogoError(null);
    const reader = new FileReader();
    reader.onload = (event) => set({ logoUrl: event.target?.result as string });
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim() || !formData.document?.trim()) return;

    const finalCompany: Company = {
      id: company?.id || `emp_${Date.now().toString().slice(-6)}`,
      name: formData.name.trim(),
      legalName: formData.legalName?.trim() || formData.name.trim(),
      document: formData.document.trim(),
      stateRegistration: formData.stateRegistration?.trim() || '',
      municipalRegistration: formData.municipalRegistration?.trim() || '',
      email: formData.email?.trim() || '',
      phone: formData.phone?.trim() || '',
      whatsapp: formData.whatsapp?.trim() || '',
      address: formData.address?.trim() || '',
      neighborhood: formData.neighborhood?.trim() || '',
      city: formData.city?.trim() || '',
      state: formData.state?.trim() || 'SP',
      zipCode: formData.zipCode?.trim() || '',
      pixKey: formData.pixKey?.trim() || formData.document.trim(),
      logoUrl: formData.logoUrl || DEFAULT_LOGO_SVG,
      defaultTerms:
        formData.defaultWarrantyTerms?.trim() ||
        formData.defaultTerms?.trim() ||
        DEFAULT_WARRANTY,
      defaultPaymentTerms: formData.defaultPaymentTerms?.trim() || DEFAULT_PAYMENT,
      defaultWarrantyTerms: formData.defaultWarrantyTerms?.trim() || DEFAULT_WARRANTY,
      defaultValidityDays: Number(formData.defaultValidityDays) || 15,
      defaultTechMethodology: formData.defaultTechMethodology || '',
      defaultTechMaterials: formData.defaultTechMaterials || '',
      defaultTechEquipment: formData.defaultTechEquipment || '',
      defaultTechPremises: formData.defaultTechPremises || '',
      defaultTechExclusions: formData.defaultTechExclusions || '',
      defaultTechTeam: formData.defaultTechTeam || '',
      defaultTechSchedule: formData.defaultTechSchedule || '',
      defaultTechQuality: formData.defaultTechQuality || '',
      defaultTechSafety: formData.defaultTechSafety || '',
      isDefault: formData.isDefault || false,
      isActive: formData.isActive !== false,
      createdAt: company?.createdAt || new Date().toISOString(),
    };
    onSave(finalCompany);
  };

  const tabs = [
    ['geral', 'Dados gerais'],
    ['fiscal', 'Dados fiscais / Proposta'],
    ['tecnico', 'Dados técnicos'],
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 overflow-y-auto">
      <div className="w-full max-w-3xl my-4 bg-[#f5f6f7] rounded-xl border border-[#d9dde1] shadow-xl flex flex-col max-h-[92vh]">
        <div className="bg-white border-b border-[#d9dde1] px-4 sm:px-6 py-3 shrink-0 sticky top-0 z-30 rounded-t-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[var(--sap-brand-soft,#e8f3ff)] text-[var(--sap-brand,#0070f2)] border border-[var(--sap-brand,#0070f2)]/20">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#1d2d3e]">
                  {company ? 'Editar Empresa / Filial' : 'Nova Empresa ou Filial'}
                </h2>
                <p className="text-xs text-[#6a6d70]">
                  Matriz/filiais, condições padrão da proposta e dados técnicos
                </p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-[#6a6d70] hover:bg-[#eaecee]">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="sap-form-tabs bg-white border-b border-[#d9dde1] px-4 sm:px-6 flex gap-1 overflow-x-auto shrink-0">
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {formTab === 'geral' && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg border border-[#d9dde1] bg-white space-y-2">
                <label className={`${labelCls} flex items-center gap-1.5`}>
                  <ImageIcon className="h-3.5 w-3.5" /> Logotipo
                </label>
                {formData.logoUrl ? (
                  <div className="flex items-center gap-3">
                    <img src={formData.logoUrl} alt="Logo" className="h-14 max-w-[160px] object-contain border border-[#d9dde1] rounded bg-white p-1" />
                    <button type="button" onClick={() => set({ logoUrl: DEFAULT_LOGO_SVG })} className="text-xs text-[var(--sap-negative,#aa0808)] flex items-center gap-1">
                      <Trash2 className="h-3.5 w-3.5" /> Remover
                    </button>
                  </div>
                ) : null}
                <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) processLogoFile(f); e.target.value = ''; }} />
                <button type="button" onClick={() => logoInputRef.current?.click()} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sap-brand,#0070f2)]">
                  <Upload className="h-3.5 w-3.5" /> Enviar logotipo
                </button>
                {logoError ? <p className="text-[11px] text-[var(--sap-negative,#aa0808)]">{logoError}</p> : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1 sm:col-span-2">
                  <label className={labelCls}>Nome fantasia *</label>
                  <input required className={fieldCls} value={formData.name || ''} onChange={(e) => set({ name: e.target.value })} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className={labelCls}>Razão social</label>
                  <input className={fieldCls} value={formData.legalName || ''} onChange={(e) => set({ legalName: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>CNPJ *</label>
                  <input required className={fieldCls + ' font-mono'} value={formData.document || ''} onChange={(e) => set({ document: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Inscrição estadual</label>
                  <input className={fieldCls} value={formData.stateRegistration || ''} onChange={(e) => set({ stateRegistration: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Inscrição municipal</label>
                  <input className={fieldCls} value={formData.municipalRegistration || ''} onChange={(e) => set({ municipalRegistration: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>E-mail</label>
                  <input type="email" className={fieldCls} value={formData.email || ''} onChange={(e) => set({ email: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Telefone</label>
                  <input className={fieldCls} value={formData.phone || ''} onChange={(e) => set({ phone: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>WhatsApp</label>
                  <input className={fieldCls} value={formData.whatsapp || ''} onChange={(e) => set({ whatsapp: e.target.value })} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className={labelCls}>Endereço</label>
                  <input className={fieldCls} value={formData.address || ''} onChange={(e) => set({ address: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Bairro</label>
                  <input className={fieldCls} value={formData.neighborhood || ''} onChange={(e) => set({ neighborhood: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>CEP</label>
                  <input className={fieldCls + ' font-mono'} value={formData.zipCode || ''} onChange={(e) => set({ zipCode: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>Cidade</label>
                  <input className={fieldCls} value={formData.city || ''} onChange={(e) => set({ city: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className={labelCls}>UF</label>
                  <input maxLength={2} className={fieldCls + ' uppercase font-mono'} value={formData.state || ''} onChange={(e) => set({ state: e.target.value.toUpperCase() })} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className={labelCls}>Chave Pix</label>
                  <input className={fieldCls} value={formData.pixKey || ''} onChange={(e) => set({ pixKey: e.target.value })} />
                </div>
              </div>
            </div>
          )}

          {formTab === 'fiscal' && (
            <div className="space-y-4">
              <p className="text-[11px] text-[#6a6d70]">
                Condições padrão incluídas automaticamente em novas <strong>Propostas / Orçamentos</strong>.
              </p>
              <div className="space-y-1">
                <label className={labelCls}>Condições de pagamento (padrão da proposta)</label>
                <textarea
                  rows={3}
                  className={fieldCls}
                  value={formData.defaultPaymentTerms || ''}
                  onChange={(e) => set({ defaultPaymentTerms: e.target.value })}
                  placeholder={DEFAULT_PAYMENT}
                />
              </div>
              <div className="space-y-1">
                <label className={labelCls}>Termos de garantia (padrão da proposta)</label>
                <textarea
                  rows={3}
                  className={fieldCls}
                  value={formData.defaultWarrantyTerms || formData.defaultTerms || ''}
                  onChange={(e) =>
                    set({
                      defaultWarrantyTerms: e.target.value,
                      defaultTerms: e.target.value,
                    })
                  }
                  placeholder={DEFAULT_WARRANTY}
                />
              </div>
              <div className="space-y-1 max-w-xs">
                <label className={labelCls}>Validade padrão da proposta (dias)</label>
                <input
                  type="number"
                  min={1}
                  className={fieldCls + ' font-mono'}
                  value={formData.defaultValidityDays ?? 15}
                  onChange={(e) => set({ defaultValidityDays: Number(e.target.value) || 15 })}
                />
              </div>
            </div>
          )}

          {formTab === 'tecnico' && (
            <div className="space-y-3">
              <p className="text-[11px] text-[#6a6d70]">
                Textos padrão da <strong>Proposta Técnica</strong> (metodologia, premissas, exclusões, etc.).
              </p>
              {(
                [
                  ['defaultTechMethodology', 'Metodologia executiva'],
                  ['defaultTechMaterials', 'Materiais'],
                  ['defaultTechEquipment', 'Equipamentos e ferramentas'],
                  ['defaultTechPremises', 'Premissas'],
                  ['defaultTechExclusions', 'Exclusões'],
                  ['defaultTechTeam', 'Equipe'],
                  ['defaultTechSchedule', 'Cronograma / prazos'],
                  ['defaultTechQuality', 'Controle de qualidade'],
                  ['defaultTechSafety', 'Segurança do trabalho'],
                ] as const
              ).map(([key, lab]) => (
                <div key={key} className="space-y-1">
                  <label className={labelCls}>{lab}</label>
                  <textarea
                    rows={key === 'defaultTechMethodology' ? 4 : 2}
                    className={fieldCls}
                    value={(formData as any)[key] || ''}
                    onChange={(e) => set({ [key]: e.target.value } as any)}
                  />
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[#d9dde1] sticky bottom-0 bg-[#f5f6f7] py-3">
            <button type="button" onClick={onClose} className="sap-btn-cancel px-4 py-2 text-xs font-semibold rounded-lg border border-[#d9dde1] bg-white text-[#32363a]">
              Cancelar
            </button>
            <button type="submit" className="sap-btn-save px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--sap-brand,#0070f2)] text-white">
              Salvar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
