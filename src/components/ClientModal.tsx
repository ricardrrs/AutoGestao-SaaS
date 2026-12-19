import React, { useState } from 'react';
import { Client, ClientRequester, ClientType, Company, SystemUser } from '../types';
import {
  X,
  Building,
  User,
  Mail,
  Phone,
  MapPin,
  Tag,
  ShieldCheck,
  Check,
  Building2,
  Briefcase,
  Plus,
  Trash2,
  UserCheck,
  Star,
  UserPlus,
} from 'lucide-react';

interface ClientModalProps {
  client?: Client | null;
  companies?: Company[];
  users?: SystemUser[];
  onClose: () => void;
  onSave: (client: Client) => void;
}

export const ClientModal: React.FC<ClientModalProps> = ({
  client,
  companies = [],
  users = [],
  onClose,
  onSave,
}) => {
  const [formTab, setFormTab] = useState('geral');
  const isEditing = !!client;

  const [id] = useState(client?.id || `cli_${Date.now().toString().slice(-6)}`);
  const [name, setName] = useState(client?.name || '');
  const [tradeName, setTradeName] = useState(client?.tradeName || '');
  const [type, setType] = useState<ClientType>(client?.type || 'pj');
  const [document, setDocument] = useState(client?.document || '');
  const [stateRegistration, setStateRegistration] = useState(client?.stateRegistration || '');
  const [phone, setPhone] = useState(client?.phone || '');
  const [whatsapp, setWhatsapp] = useState(client?.whatsapp || '');
  const [email, setEmail] = useState(client?.email || '');
  const [address, setAddress] = useState(client?.address || '');
  const [neighborhood, setNeighborhood] = useState(client?.neighborhood || '');
  const [city, setCity] = useState(client?.city || 'Campinas');
  const [state, setState] = useState(client?.state || 'SP');
  const [zipCode, setZipCode] = useState(client?.zipCode || '');
  const [contactPerson, setContactPerson] = useState(client?.contactPerson || '');
  const [contactRole, setContactRole] = useState(client?.contactRole || '');
  const [segment, setSegment] = useState(client?.segment || 'Indústria Química / Petroquímica');
  const [status, setStatus] = useState<'active' | 'inactive'>(client?.status || 'active');
  const [creditLimit, setCreditLimit] = useState(client?.creditLimit ? String(client.creditLimit) : '');
  const [notes, setNotes] = useState(client?.notes || '');
  const [companyId, setCompanyId] = useState(client?.companyId || companies[0]?.id || '');
  const [assignedUserId, setAssignedUserId] = useState(client?.assignedUserId || '');

  // Solicitantes cadastrados para este cliente (supervisores/fiscais responsáveis pelas OS, RDO, DHT e BM)
  const [requesters, setRequesters] = useState<ClientRequester[]>(() => client?.requesters || []);
  const [isAddingRequester, setIsAddingRequester] = useState(false);
  const [reqName, setReqName] = useState('');
  const [reqRole, setReqRole] = useState('Supervisor de Manutenção');
  const [reqDept, setReqDept] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqDoc, setReqDoc] = useState('');
  const [reqIsDefault, setReqIsDefault] = useState(false);

  const handleAddRequester = () => {
    if (!reqName.trim()) return;
    const newReq: ClientRequester = {
      id: `req_${Date.now().toString().slice(-6)}`,
      clientId: id,
      name: reqName.trim(),
      role: reqRole.trim() || 'Supervisor de Campo',
      department: reqDept.trim() || undefined,
      phone: reqPhone.trim() || undefined,
      whatsapp: reqPhone.trim() || undefined,
      email: reqEmail.trim() || undefined,
      document: reqDoc.trim() || undefined,
      isDefault: reqIsDefault || requesters.length === 0,
      createdAt: new Date().toISOString(),
    };

    if (newReq.isDefault) {
      setRequesters((prev) => [...prev.map((r) => ({ ...r, isDefault: false })), newReq]);
    } else {
      setRequesters((prev) => [...prev, newReq]);
    }

    setReqName('');
    setReqRole('Supervisor de Manutenção');
    setReqDept('');
    setReqPhone('');
    setReqEmail('');
    setReqDoc('');
    setReqIsDefault(false);
    setIsAddingRequester(false);
  };

  const handleRemoveRequester = (reqId: string) => {
    setRequesters((prev) => prev.filter((r) => r.id !== reqId));
  };

  const handleToggleDefault = (reqId: string) => {
    setRequesters((prev) =>
      prev.map((r) => ({
        ...r,
        isDefault: r.id === reqId,
      }))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSave({
      id,
      name: name.trim(),
      tradeName: tradeName.trim() || undefined,
      type,
      document: document.trim(),
      stateRegistration: stateRegistration.trim() || undefined,
      phone: phone.trim(),
      whatsapp: whatsapp.trim() || phone.trim(),
      email: email.trim(),
      address: address.trim(),
      neighborhood: neighborhood.trim() || undefined,
      city: city.trim(),
      state: state.trim() || 'SP',
      zipCode: zipCode.trim() || undefined,
      contactPerson: contactPerson.trim() || undefined,
      contactRole: contactRole.trim() || undefined,
      segment: segment.trim() || undefined,
      status,
      creditLimit: creditLimit ? Number(creditLimit) : undefined,
      notes: notes.trim() || undefined,
      companyId: companyId || undefined,
      assignedUserId: assignedUserId || undefined,
      requesters: requesters.length > 0 ? requesters : undefined,
      createdAt: client?.createdAt || new Date().toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4 backdrop-blur-xs flex justify-center items-center">
      <div className="w-full max-w-4xl bg-[#f5f6f7] rounded-xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        <div className="bg-white border-b border-[#d9dde1] px-4 sm:px-6 py-2 shrink-0 sticky top-0 z-30">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[#6a6d70] font-mono">
                {id} · {isEditing ? 'Alterar' : 'Incluir'}
              </p>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1d2d3e] tracking-tight">
                {isEditing ? 'Alterar Contato / Cliente' : 'Novo Contato / Cliente'}
              </h1>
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
            ['contato', 'Contatos e vínculos']] as const).map(([tid, tlab]) => (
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-semibold text-neutral-300">
                Razão Social ou Nome Completo *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Química Industrial Bandeirantes S/A"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300">Tipo de Cliente</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ClientType)}
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none cursor-pointer"
              >
                <option value="pj">Pessoa Jurídica (PJ)</option>
                <option value="pf">Pessoa Física (PF)</option>
              </select>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-neutral-300">Nome Fantasia / Planta Industrial</label>
              <input
                type="text"
                value={tradeName}
                onChange={(e) => setTradeName(e.target.value)}
                placeholder="Ex: Bandeirantes Química - Planta Campinas"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300">
                {type === 'pj' ? 'CNPJ' : 'CPF'}
              </label>
              <input
                type="text"
                value={document}
                onChange={(e) => setDocument(e.target.value)}
                placeholder={type === 'pj' ? '00.000.000/0001-00' : '000.000.000-00'}
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 font-mono focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300">Inscrição Estadual (IE)</label>
              <input
                type="text"
                value={stateRegistration}
                onChange={(e) => setStateRegistration(e.target.value)}
                placeholder="Ex: 123.456.789.000 ou Isento"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 font-mono focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300">Ramo / Segmento de Atuação</label>
              <input
                type="text"
                value={segment}
                onChange={(e) => setSegment(e.target.value)}
                placeholder="Ex: Farmacêutica, Alimentícia, Química"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300">Status Cadastral</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none cursor-pointer"
              >
                <option value="active">Ativo (Permite novas OS/Propostas)</option>
                <option value="inactive">Inativo (Bloqueado temporariamente)</option>
              </select>
            </div>
          </div>

          {/* Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-neutral-800">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300">Telefone Comercial</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(19) 3456-7890"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300">WhatsApp para RDO e OS</label>
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="(19) 99123-4567"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-neutral-300">E-mail Comercial / Faturamento</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="compras@quimicabandeirantes.com.br"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-neutral-300">Nome do Contato Principal</label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="Ex: Eng. Marcelo Alcantara"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-neutral-300">Cargo / Função do Contato</label>
              <input
                type="text"
                value={contactRole}
                onChange={(e) => setContactRole(e.target.value)}
                placeholder="Ex: Gerente de Manutenção Industrial / Fiscal de Contrato"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          </div>
          )}

          {formTab === 'contato' && (
          <div className="space-y-3">
          {/* Solicitantes & Supervisores do Cliente */}
          <div className="pt-3 border-t border-neutral-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-bold text-neutral-200 uppercase tracking-wide flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-amber-400" />
                  <span>Solicitantes & Supervisores do Cliente</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
                    {requesters.length} {requesters.length === 1 ? 'cadastrado' : 'cadastrados'}
                  </span>
                </label>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  Profissionais autorizados pelo cliente para solicitar serviços, conferir checklists e assinar relatórios (OS, RDO, DHT, BM)
                </p>
              </div>

              {!isAddingRequester && (
                <button
                  type="button"
                  onClick={() => setIsAddingRequester(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-750 border border-neutral-700 text-xs font-semibold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Novo Solicitante</span>
                </button>
              )}
            </div>

            {/* Quick Add Form */}
            {isAddingRequester && (
              <div className="p-4 rounded-xl border border-amber-500/30 bg-neutral-950/70 space-y-3 animate-in fade-in">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                  <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4" />
                    <span>Cadastrar Novo Solicitante / Supervisor</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsAddingRequester(false)}
                    className="text-neutral-400 hover:text-white text-xs"
                  >
                    Fechar
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[11px] font-semibold text-neutral-300">Nome Completo *</label>
                    <input
                      type="text"
                      value={reqName}
                      onChange={(e) => setReqName(e.target.value)}
                      placeholder="Ex: Carlos Eduardo Silveira"
                      className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-neutral-300">Cargo / Função</label>
                    <input
                      type="text"
                      value={reqRole}
                      onChange={(e) => setReqRole(e.target.value)}
                      placeholder="Ex: Supervisor Operacional"
                      className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-neutral-300">Setor / Linha</label>
                    <input
                      type="text"
                      value={reqDept}
                      onChange={(e) => setReqDept(e.target.value)}
                      placeholder="Ex: Utilidades / Caldeiras"
                      className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-neutral-300">Telefone / WhatsApp</label>
                    <input
                      type="text"
                      value={reqPhone}
                      onChange={(e) => setReqPhone(e.target.value)}
                      placeholder="(19) 99876-5432"
                      className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-neutral-300">E-mail</label>
                    <input
                      type="email"
                      value={reqEmail}
                      onChange={(e) => setReqEmail(e.target.value)}
                      placeholder="supervisor@cliente.com"
                      className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-neutral-300">CPF / Matrícula Funcional</label>
                    <input
                      type="text"
                      value={reqDoc}
                      onChange={(e) => setReqDoc(e.target.value)}
                      placeholder="Matrícula 88412 ou CPF"
                      className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="reqDefaultCheck"
                      checked={reqIsDefault}
                      onChange={(e) => setReqIsDefault(e.target.checked)}
                      className="rounded border-neutral-700 text-amber-500 focus:ring-0"
                    />
                    <label htmlFor="reqDefaultCheck" className="text-xs text-neutral-300 cursor-pointer">
                      Definir como Solicitante Padrão para emissão de Ordens de Serviço deste cliente
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setIsAddingRequester(false)}
                    className="px-3 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 text-xs font-medium text-neutral-300 hover:bg-neutral-700"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleAddRequester}
                    disabled={!reqName.trim()}
                    className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Adicionar Solicitante</span>
                  </button>
                </div>
              </div>
            )}

            {/* Requesters List */}
            {requesters.length > 0 ? (
              <div className="space-y-2">
                {requesters.map((req) => (
                  <div
                    key={req.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-neutral-800 bg-neutral-950/40 hover:bg-neutral-950/60 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
                        {req.name
                          .split(' ')
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join('')}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-neutral-200 truncate">{req.name}</p>
                          {req.isDefault && (
                            <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.2 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                              <Star className="w-2.5 h-2.5 fill-amber-400" />
                              Padrão
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-400 truncate">
                          {req.role} {req.department ? `· ${req.department}` : ''}{' '}
                          {req.phone ? `· ${req.phone}` : ''}{' '}
                          {req.document ? `· Doc: ${req.document}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 ml-2">
                      {!req.isDefault && (
                        <button
                          type="button"
                          onClick={() => handleToggleDefault(req.id)}
                          className="px-2 py-1 rounded text-[11px] text-neutral-400 hover:text-amber-400 hover:bg-neutral-800 transition-colors"
                          title="Tornar Solicitante Padrão"
                        >
                          Tornar Padrão
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveRequester(req.id)}
                        className="p-1.5 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-neutral-800 transition-colors cursor-pointer"
                        title="Remover Solicitante"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              !isAddingRequester && (
                <div className="p-3 rounded-xl border border-dashed border-neutral-800 text-center">
                  <p className="text-xs text-neutral-400">
                    Nenhum solicitante cadastrado no momento. O gestor do contrato atuará como responsável padrão.
                  </p>
                </div>
              )
            )}
          </div>

          {/* Corporate Binding & Assigned Team */}
          <div className="pt-2 border-t border-neutral-800 space-y-3">
            <div>
              <label className="text-xs font-bold text-neutral-200 uppercase tracking-wide flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-amber-400" />
                <span>Vínculo com Empresa & Equipe Responsável</span>
              </label>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                Defina qual unidade da empresa fatura o contrato e qual colaborador é o responsável técnico ou comercial
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Empresa / Filial Responsável *</span>
                </label>
                <select
                  value={companyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none cursor-pointer"
                >
                  <option value="">Selecione uma filial...</option>
                  {companies.map((comp) => (
                    <option key={comp.id} value={comp.id}>
                      {comp.name} ({comp.document}) {comp.city ? `· ${comp.city}/${comp.state}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Técnico / Responsável Comercial</span>
                </label>
                <select
                  value={assignedUserId}
                  onChange={(e) => setAssignedUserId(e.target.value)}
                  className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none cursor-pointer"
                >
                  <option value="">Nenhum responsável específico atribuído</option>
                  {users.map((usr) => (
                    <option key={usr.id} value={usr.id}>
                      {usr.name} — {usr.department || usr.role} ({usr.email})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Location Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-neutral-800">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-semibold text-neutral-300">Endereço de Execução / Obra</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Rodovia Anhanguera, km 112 - Setor Sul"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300">Bairro</label>
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="Distrito Industrial"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300">CEP</label>
              <input
                type="text"
                value={zipCode}
                onChange={(e) => setZipCode(e.target.value)}
                placeholder="13000-000"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 font-mono focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1 sm:col-span-3">
              <label className="text-xs font-semibold text-neutral-300">Cidade</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Campinas"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-neutral-300">Estado (UF)</label>
              <input
                type="text"
                maxLength={2}
                value={state}
                onChange={(e) => setState(e.target.value.toUpperCase())}
                placeholder="SP"
                className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2.5 text-xs text-neutral-100 uppercase font-mono focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Notes and Constraints */}
          <div className="space-y-1 pt-2 border-t border-neutral-800">
            <label className="text-xs font-semibold text-neutral-300">
              Observações Operacionais & Requisitos de Acesso
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Exigências de segurança, integração prévia de funcionários, ASO em dia, crachá na portaria 2..."
              className="w-full rounded-xl border border-neutral-700 bg-neutral-800/80 p-3 text-xs text-neutral-100 focus:border-amber-500 focus:outline-none resize-none"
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
