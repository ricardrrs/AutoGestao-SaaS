import React, { useState } from 'react';
import { Client, Company, SystemUser, UserPermissions, UserRole, UserStatus } from '../types';
import { X, User, Mail, Phone, Shield, Building2, Check, Lock, Briefcase, Search, CheckCheck } from 'lucide-react';

interface UserModalProps {
  user?: SystemUser | null;
  companies: Company[];
  clients: Client[];
  onClose: () => void;
  onSave: (user: SystemUser) => void;
}

const DEFAULT_PERMISSIONS: Record<UserRole, UserPermissions> = {
  admin: {
    canManageUsers: true,
    canManageCompanies: true,
    canManageFinancial: true,
    canSignTechnicalReports: true,
    canApproveQuotes: true,
    canEditWorkOrders: true,
  },
  manager: {
    canManageUsers: false,
    canManageCompanies: false,
    canManageFinancial: true,
    canSignTechnicalReports: true,
    canApproveQuotes: true,
    canEditWorkOrders: true,
  },
  technician: {
    canManageUsers: false,
    canManageCompanies: false,
    canManageFinancial: false,
    canSignTechnicalReports: true,
    canApproveQuotes: false,
    canEditWorkOrders: true,
  },
  finance: {
    canManageUsers: false,
    canManageCompanies: false,
    canManageFinancial: true,
    canSignTechnicalReports: false,
    canApproveQuotes: false,
    canEditWorkOrders: false,
  },
  operator: {
    canManageUsers: false,
    canManageCompanies: false,
    canManageFinancial: false,
    canSignTechnicalReports: false,
    canApproveQuotes: false,
    canEditWorkOrders: false,
  },
  requester: {
    canManageUsers: false,
    canManageCompanies: false,
    canManageFinancial: false,
    canSignTechnicalReports: true,
    canApproveQuotes: false,
    canEditWorkOrders: false,
  },
};

export const UserModal: React.FC<UserModalProps> = ({
  user,
  companies,
  clients,
  onClose,
  onSave,
}) => {
  const [formTab, setFormTab] = useState('geral');
  const [formData, setFormData] = useState<Partial<SystemUser>>(() => {
    if (user) {
      return {
        ...user,
        password: '',
        companyIds: user.companyIds && user.companyIds.length > 0 ? user.companyIds : companies.map((c) => c.id),
        clientIds: user.clientIds && user.clientIds.length > 0 ? user.clientIds : clients.map((c) => c.id),
      };
    }
    return {
      name: '',
      email: '',
      password: '',
      phone: '',
      role: 'technician',
      status: 'active',
      department: 'Operações de Campo',
      companyIds: companies.map((c) => c.id),
      clientIds: clients.map((c) => c.id),
      permissions: { ...DEFAULT_PERMISSIONS.technician },
      notes: '',
    };
  });

  const [clientSearch, setClientSearch] = useState('');
  const [allClientsMode, setAllClientsMode] = useState<boolean>(() => {
    if (!user) return true;
    if (!user.clientIds || user.clientIds.length === 0) return true;
    return user.clientIds.length >= clients.length;
  });

  const handleRoleChange = (role: UserRole) => {
    setFormData((prev) => ({
      ...prev,
      role,
      permissions: { ...DEFAULT_PERMISSIONS[role] },
    }));
  };

  const handleToggleCompany = (companyId: string) => {
    const current = formData.companyIds || [];
    const next = current.includes(companyId)
      ? current.filter((id) => id !== companyId)
      : [...current, companyId];
    setFormData({ ...formData, companyIds: next });
  };

  const handleSelectAllCompanies = () => {
    setFormData({ ...formData, companyIds: companies.map((c) => c.id) });
  };

  const handleClearCompanies = () => {
    setFormData({ ...formData, companyIds: [] });
  };

  const handleToggleClient = (clientId: string) => {
    const current = formData.clientIds || [];
    const next = current.includes(clientId)
      ? current.filter((id) => id !== clientId)
      : [...current, clientId];
    setFormData({ ...formData, clientIds: next });
    setAllClientsMode(next.length === clients.length);
  };

  const handleSelectAllClients = () => {
    setFormData({ ...formData, clientIds: clients.map((c) => c.id) });
    setAllClientsMode(true);
  };

  const handleClearClients = () => {
    setFormData({ ...formData, clientIds: [] });
    setAllClientsMode(false);
  };

  const handleTogglePermission = (key: keyof UserPermissions) => {
    const perms = formData.permissions || { ...DEFAULT_PERMISSIONS[formData.role || 'technician'] };
    setFormData({
      ...formData,
      permissions: {
        ...perms,
        [key]: !perms[key],
      },
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim() || !formData.email?.trim()) return;

    const assignedCompanyIds =
      formData.companyIds && formData.companyIds.length > 0
        ? formData.companyIds
        : companies.map((c) => c.id);

    const assignedClientIds = allClientsMode
      ? clients.map((c) => c.id)
      : (formData.clientIds && formData.clientIds.length > 0 ? formData.clientIds : []);

    const finalUser: SystemUser = {
      id: user?.id || `usr_${Date.now().toString().slice(-6)}`,
      name: formData.name.trim(),
      email: formData.email.trim(),
      password: formData.password?.trim() || user?.password || '123456',
      phone: formData.phone?.trim() || '',
      role: formData.role || 'technician',
      status: (formData.status as UserStatus) || 'active',
      department: formData.department?.trim() || 'Geral',
      companyIds: assignedCompanyIds,
      clientIds: assignedClientIds,
      clientId: formData.role === 'requester' ? formData.clientId : undefined,
      clientRequesterId: formData.role === 'requester' ? formData.clientRequesterId : undefined,
      permissions: formData.permissions || { ...DEFAULT_PERMISSIONS[formData.role || 'technician'] },
      notes: formData.notes?.trim() || '',
      createdAt: user?.createdAt || new Date().toISOString(),
      lastLogin: user?.lastLogin,
    };

    onSave(finalUser);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-3xl bg-[#f5f6f7] rounded-xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        <div className="bg-white border-b border-[#d9dde1] px-4 sm:px-6 py-2 shrink-0 sticky top-0 z-30">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[#6a6d70] font-mono">
                {user?.id || 'novo'} · {user ? 'Alterar' : 'Incluir'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1d2d3e] tracking-tight">
                {user ? 'Alterar Usuário do Sistema' : 'Novo Usuário do Sistema'}
              </h1>
              <p className="text-sm text-[#6a6d70] mt-0.5">
                Controle de perfis de acesso, equipe técnica e operadores locais
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="text-sm font-semibold text-[#0064d9] hover:underline px-2 py-1"
              >
                Voltar
              </button>
            </div>
          </div>
        </div>

        <div className="sap-form-tabs bg-white border-b border-[#d9dde1] px-4 sm:px-6 flex gap-1 overflow-x-auto shrink-0 sticky top-[3.25rem] z-29">
          {([['geral', 'Dados gerais'],
            ['acessos', 'Permissões e vínculos']] as const).map(([tid, tlab]) => (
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="sap-form-body p-3 space-y-3 max-h-[calc(85vh-130px)] overflow-y-auto">
          {formTab === 'geral' && (
          <div className="space-y-3">
          {/* Main Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-neutral-300">Nome Completo do Usuário *</label>
              <input
                type="text"
                required
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Carlos Eduardo de Oliveira"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-neutral-400" />
                <span>E-mail Corporativo *</span>
              </label>
              <input
                type="email"
                required
                value={formData.email || ''}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="carlos@isolrocha.com"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-neutral-400" />
                <span>Telefone / WhatsApp</span>
              </label>
              <input
                type="text"
                value={formData.phone || ''}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="(11) 98765-4321"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300">Departamento / Setor</label>
              <input
                type="text"
                value={formData.department || ''}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                placeholder="Ex: Operações Técnicas, Comercial, Financeiro"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300">Status da Conta</label>
              <select
                value={formData.status || 'active'}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as UserStatus })}
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none cursor-pointer"
              >
                <option value="active">Ativo (Acesso Liberado)</option>
                <option value="inactive">Inativo (Acesso Bloqueado)</option>
              </select>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-neutral-300 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Senha de Acesso ao Sistema</span>
                </span>
                <span className="text-[10px] text-neutral-500">
                  {user ? 'Deixe em branco para manter a senha atual' : 'Padrão caso não preenchido: 123456'}
                </span>
              </label>
              <input
                type="text"
                value={formData.password || ''}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder={user ? 'Digite nova senha para alterar...' : 'Digite a senha do colaborador (ex: 123456)'}
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 font-mono focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          </div>
          )}

          {formTab === 'acessos' && (
          <div className="space-y-3">
          {/* Profile / Role Selection */}
          <div className="space-y-2 pt-2 border-t border-neutral-800">
            <label className="text-xs font-bold text-neutral-200 uppercase tracking-wide flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-amber-400" />
              <span>Perfil de Acesso & Função</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                {
                  role: 'admin' as UserRole,
                  title: 'Administrador Geral',
                  desc: 'Acesso total irrestrito (Usuários, Empresas, Financeiro, RDO, OS).',
                  color: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
                },
                {
                  role: 'manager' as UserRole,
                  title: 'Gerente Operacional / Comercial',
                  desc: 'Aprova propostas, gerencia clientes, ordens e relatórios.',
                  color: 'border-blue-500/40 bg-blue-500/10 text-blue-300',
                },
                {
                  role: 'technician' as UserRole,
                  title: 'Técnico de Campo / Encarregado',
                  desc: 'Emite Relatório Diário (RDO) com fotos, DHT e preenche checklists de OS.',
                  color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
                },
                {
                  role: 'finance' as UserRole,
                  title: 'Analista Financeiro',
                  desc: 'Acesso a lançamentos, faturamento de medições (BM), contas e DRE.',
                  color: 'border-purple-500/40 bg-purple-500/10 text-purple-300',
                },
                {
                  role: 'requester' as UserRole,
                  title: 'Solicitante / Supervisor do Cliente',
                  desc: 'Usuário do cliente: confere checklist e assina relatórios (OS, RDO, DHT, BM).',
                  color: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
                },
              ].map((item) => {
                const isSelected = formData.role === item.role;
                return (
                  <div
                    key={item.role}
                    onClick={() => handleRoleChange(item.role)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                      isSelected
                        ? item.color + ' ring-1 ring-amber-500/40'
                        : 'border-neutral-800 bg-neutral-800/40 hover:bg-neutral-800/80 text-neutral-300'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full mt-0.5 shrink-0 flex items-center justify-center border ${
                        isSelected ? 'border-amber-400 bg-amber-400' : 'border-neutral-600 bg-neutral-800'
                      }`}
                    >
                      {isSelected && <Check className="w-2.5 h-2.5 text-neutral-950 stroke-[3]" />}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-neutral-100">{item.title}</p>
                      <p className="text-[11px] text-neutral-400 mt-0.5 leading-snug">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* If Requester role, show Client Association Card */}
            {formData.role === 'requester' && (
              <div className="p-3.5 rounded-xl border border-cyan-500/30 bg-cyan-950/20 space-y-3">
                <div className="flex items-center gap-2 text-cyan-400 font-semibold text-xs">
                  <Briefcase className="w-4 h-4" />
                  <span>Vincular ao Cliente Solicitante</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-neutral-300">Cliente Pertencente *</label>
                    <select
                      value={formData.clientId || ''}
                      onChange={(e) => {
                        const selClientId = e.target.value;
                        const clientObj = clients.find((c) => c.id === selClientId);
                        setFormData({
                          ...formData,
                          clientId: selClientId,
                          clientIds: [selClientId],
                          clientRequesterId: clientObj?.requesters?.[0]?.id || '',
                        });
                      }}
                      className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs text-neutral-100 focus:border-cyan-500 focus:outline-none cursor-pointer"
                    >
                      <option value="">Selecione a empresa contratante / cliente...</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.document})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-neutral-300">Vínculo com Cadastro de Solicitante</label>
                    <select
                      value={formData.clientRequesterId || ''}
                      onChange={(e) => setFormData({ ...formData, clientRequesterId: e.target.value })}
                      className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs text-neutral-100 focus:border-cyan-500 focus:outline-none cursor-pointer"
                    >
                      <option value="">Nenhum registro específico (Supervisor Avulso)</option>
                      {clients
                        .find((c) => c.id === formData.clientId)
                        ?.requesters?.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} — {r.role} {r.department ? `(${r.department})` : ''}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
                <p className="text-[11px] text-neutral-400">
                  Este usuário terá acesso focado no checklist operacional e na assinatura digital formal das Ordens de Serviço, RDO, DHT e Medições (BM).
                </p>
              </div>
            )}
          </div>

          {/* Granular Permissions Checkboxes */}
          <div className="space-y-2 pt-2 border-t border-neutral-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-neutral-200 uppercase tracking-wide flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-amber-400" />
                <span>Permissões Específicas do Usuário</span>
              </label>
              <span className="text-[10px] text-neutral-400">Personalize conforme necessário</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-neutral-950/50 p-3 rounded-xl border border-neutral-800 text-xs">
              {[
                { key: 'canEditWorkOrders' as keyof UserPermissions, label: 'Criar e Editar Ordens de Serviço (OS)' },
                { key: 'canSignTechnicalReports' as keyof UserPermissions, label: 'Preencher e Assinar RDOs / DHTs' },
                { key: 'canApproveQuotes' as keyof UserPermissions, label: 'Emitir e Aprovar Orçamentos' },
                { key: 'canManageFinancial' as keyof UserPermissions, label: 'Acessar Módulo Financeiro & DRE' },
                { key: 'canManageCompanies' as keyof UserPermissions, label: 'Gerenciar Empresas & Filiais' },
                { key: 'canManageUsers' as keyof UserPermissions, label: 'Cadastrar e Editar Usuários do Sistema' },
              ].map((p) => {
                const checked = formData.permissions?.[p.key] || false;
                return (
                  <label
                    key={p.key}
                    className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-neutral-800/50 cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleTogglePermission(p.key)}
                      className="rounded border-neutral-700 bg-neutral-800 text-amber-500 focus:ring-amber-500/20"
                    />
                    <span className={`text-[11px] ${checked ? 'text-neutral-200 font-medium' : 'text-neutral-400'}`}>
                      {p.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Companies Assignment */}
          <div className="space-y-2.5 pt-3 border-t border-neutral-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-neutral-200 uppercase tracking-wide flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-amber-400" />
                <span>Vínculo com Empresas & Filiais</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono font-medium text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  {(formData.companyIds || []).length} de {companies.length} vinculadas
                </span>
                <button
                  type="button"
                  onClick={handleSelectAllCompanies}
                  className="text-[10px] text-neutral-400 hover:text-amber-400 transition-colors"
                >
                  Todas
                </button>
                <span className="text-neutral-600">·</span>
                <button
                  type="button"
                  onClick={handleClearCompanies}
                  className="text-[10px] text-neutral-400 hover:text-neutral-200 transition-colors"
                >
                  Limpar
                </button>
              </div>
            </div>
            <p className="text-[11px] text-neutral-400">
              Selecione as filiais e unidades em que este colaborador tem autorização operacional e cadastral:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {companies.map((comp) => {
                const isChecked = (formData.companyIds || []).includes(comp.id);
                return (
                  <div
                    key={comp.id}
                    onClick={() => handleToggleCompany(comp.id)}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                      isChecked
                        ? 'border-amber-500/50 bg-amber-500/10 text-amber-300 ring-1 ring-amber-500/20'
                        : 'border-neutral-800 bg-neutral-800/40 hover:bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    <div className="truncate pr-2">
                      <p className="text-xs font-semibold text-neutral-100 truncate">{comp.name}</p>
                      <p className="text-[10px] text-neutral-400 truncate">
                        {comp.document} {comp.city ? `· ${comp.city}/${comp.state}` : ''}
                      </p>
                    </div>
                    <div
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        isChecked ? 'border-amber-500 bg-amber-500 text-neutral-950' : 'border-neutral-700 bg-neutral-800'
                      }`}
                    >
                      {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Clients Assignment */}
          <div className="space-y-3 pt-3 border-t border-neutral-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-neutral-200 uppercase tracking-wide flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-amber-400" />
                <span>Vínculo com Carteira de Clientes</span>
              </label>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono font-medium text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  {allClientsMode ? `Todos (${clients.length})` : `${(formData.clientIds || []).length} de ${clients.length}`}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-neutral-400">
              Associe este usuário aos clientes que ele atende em campo, emite RDOs, orçamentos ou fiscaliza:
            </p>

            {/* Mode Selector: All vs Custom */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSelectAllClients}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  allClientsMode
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
                    : 'border-neutral-800 bg-neutral-800/40 text-neutral-400 hover:bg-neutral-800'
                }`}
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Acesso Global (Todos os Clientes)</span>
              </button>

              <button
                type="button"
                onClick={() => setAllClientsMode(false)}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  !allClientsMode
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
                    : 'border-neutral-800 bg-neutral-800/40 text-neutral-400 hover:bg-neutral-800'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>Clientes Específicos da Carteira</span>
              </button>
            </div>

            {/* Custom clients interactive selector */}
            {!allClientsMode && (
              <div className="space-y-2 bg-neutral-950/60 p-3 rounded-xl border border-neutral-800">
                <div className="flex items-center justify-between gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={clientSearch}
                      onChange={(e) => setClientSearch(e.target.value)}
                      placeholder="Filtrar cliente por nome, CNPJ ou cidade..."
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-neutral-200 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, clientIds: clients.map((c) => c.id) });
                      }}
                      className="text-[10px] text-neutral-400 hover:text-amber-400 transition-colors"
                    >
                      Marcar Todos
                    </button>
                    <span className="text-neutral-700">·</span>
                    <button
                      type="button"
                      onClick={handleClearClients}
                      className="text-[10px] text-neutral-400 hover:text-neutral-200 transition-colors"
                    >
                      Desmarcar
                    </button>
                  </div>
                </div>

                <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                  {clients
                    .filter((cli) => {
                      if (!clientSearch.trim()) return true;
                      const q = clientSearch.toLowerCase();
                      return (
                        cli.name.toLowerCase().includes(q) ||
                        (cli.tradeName && cli.tradeName.toLowerCase().includes(q)) ||
                        cli.document.includes(q) ||
                        cli.city.toLowerCase().includes(q)
                      );
                    })
                    .map((cli) => {
                      const isChecked = (formData.clientIds || []).includes(cli.id);
                      return (
                        <div
                          key={cli.id}
                          onClick={() => handleToggleClient(cli.id)}
                          className={`p-2 rounded-lg border transition-all cursor-pointer flex items-center justify-between ${
                            isChecked
                              ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                              : 'border-neutral-800/80 bg-neutral-900/50 hover:bg-neutral-800/60 text-neutral-400'
                          }`}
                        >
                          <div className="truncate pr-2">
                            <p className="text-xs font-semibold text-neutral-100 truncate">{cli.name}</p>
                            <p className="text-[10px] text-neutral-400 truncate">
                              {cli.tradeName ? `${cli.tradeName} · ` : ''}
                              {cli.city}/{cli.state} {cli.segment ? `· ${cli.segment}` : ''}
                            </p>
                          </div>
                          <div
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              isChecked ? 'border-amber-500 bg-amber-500 text-neutral-950' : 'border-neutral-700 bg-neutral-800'
                            }`}
                          >
                            {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>

          {/* Observations */}
          <div className="space-y-1 pt-2 border-t border-neutral-800">
            <label className="text-xs font-semibold text-neutral-300">Observações / Registros Internos</label>
            <textarea
              rows={2}
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Ex: Registro no CREA/CFT nº 12345/SP, técnico responsável pela planta Bandeirantes."
              className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none resize-none"
            />
          </div>

          </div>
          )}

          {/* Actions */}
          <div className="sap-form-footer">
              <button type="button" onClick={onClose} className="sap-btn-cancel">Cancelar</button>
              <button type="submit" className="sap-btn-save">Salvar</button>
            </div>
        </form>
      </div>
    </div>
  );
};
