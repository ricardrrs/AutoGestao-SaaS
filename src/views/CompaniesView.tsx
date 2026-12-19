import React, { useState } from 'react';
import { Client, Company, SystemUser } from '../types';
import { storage } from '../services/storage';
import { downloadFile, formatDocument } from '../utils/formatters';
import {
  Building2,
  Plus,
  Download,
  CheckCircle2,
  Check,
  Edit2,
  Trash2,
  MapPin,
  Phone,
  Mail,
  CreditCard,
  FileText,
  Search,
  Users,
  Briefcase,
  User,
} from 'lucide-react';

interface CompaniesViewProps {
  companies: Company[];
  users?: SystemUser[];
  clients?: Client[];
  activeCompanyId: string;
  onNewCompany: () => void;
  onEditCompany: (company: Company) => void;
  onDeleteCompany: (id: string) => void;
  onSetActiveCompany: (id: string) => void;
}

export const CompaniesView: React.FC<CompaniesViewProps> = ({
  companies,
  users = [],
  clients = [],
  activeCompanyId,
  onNewCompany,
  onEditCompany,
  onDeleteCompany,
  onSetActiveCompany,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredCompanies = companies.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.legalName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.document.includes(searchTerm) ||
      (c.city && c.city.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleExportCSV = () => {
    const csv = storage.exportCompaniesCSV();
    const date = new Date().toISOString().split('T')[0];
    downloadFile(csv, `empresas-filiais-${date}.csv`, 'text/csv;charset=utf-8;');
  };

  const activeCompany = companies.find((c) => c.id === activeCompanyId) || companies[0];

  return (
    <div className="space-y-2">
      <div className="page-toolbar space-y-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-100 flex items-center gap-2.5">
              <Building2 className="h-6 w-6 text-amber-400" />
              Empresas & Filiais
            </h1>
            <span className="text-xs bg-amber-500/15 text-amber-400 font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
              {companies.length} cadastradas
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-1">
            Gestão de matriz, filiais e razões sociais para emissão de Ordens de Serviço, RDOs, faturamento e propostas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2 text-xs font-semibold text-neutral-200 hover:bg-neutral-700 hover:text-white transition-colors cursor-pointer"
            title="Exportar planilha de empresas e filiais"
          >
            <Download className="h-3.5 w-3.5 text-neutral-400" />
            <span>Exportar CSV</span>
          </button>

          <button
            onClick={onNewCompany}
            className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-neutral-950 transition-colors hover:bg-amber-400 shadow-md cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Nova Empresa / Filial</span>
          </button>
        </div>
      </div>

      {/* Active Workspace Banner */}
      {activeCompany && (
        <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-950/25 via-neutral-900 to-neutral-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-16 h-14 rounded-xl border border-neutral-700 bg-neutral-950 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
              {activeCompany.logoUrl ? (
                <img src={activeCompany.logoUrl} alt={activeCompany.name} className="w-full h-full object-contain" />
              ) : (
                <Building2 className="w-7 h-7 text-amber-400" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/40 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Empresa Ativa no Workspace
                </span>
                <span className="text-[10px] text-neutral-400 font-mono">CNPJ: {formatDocument(activeCompany.document)}</span>
              </div>
              <h2 className="text-base font-bold text-neutral-100 mt-1">{activeCompany.name}</h2>
              <p className="text-xs text-neutral-400">{activeCompany.legalName}</p>
            </div>
          </div>

          <div className="text-xs text-neutral-400 sm:text-right">
            <span className="block text-neutral-300 font-medium">Cabeçalhos técnicos sincronizados</span>
            <span className="text-[11px] text-neutral-500">
              {activeCompany.city}/{activeCompany.state} · Tel: {activeCompany.phone}
            </span>
          </div>
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar filial por nome fantasia, razão social, CNPJ ou cidade..."
          className="w-full rounded-xl border border-neutral-800 bg-neutral-900/90 pl-10 pr-4 py-2 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
        />
      </div>

      {/* Companies Grid */}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filteredCompanies.map((comp) => {
          const isActive = comp.id === activeCompanyId;

          return (
            <div
              key={comp.id}
              className={`rounded-2xl border p-5 space-y-4 transition-all relative ${
                isActive
                  ? 'border-amber-500/50 bg-neutral-900/90 shadow-md ring-1 ring-amber-500/20'
                  : 'border-neutral-800 bg-neutral-900/60 hover:border-neutral-700'
              }`}
            >
              {/* Top Header: Logo + Names + Status */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-12 rounded-xl border border-neutral-700/80 bg-neutral-950 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                    {comp.logoUrl ? (
                      <img src={comp.logoUrl} alt={comp.name} className="w-full h-full object-contain" />
                    ) : (
                      <Building2 className="w-6 h-6 text-neutral-500" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-neutral-100">{comp.name}</h3>
                      {isActive && (
                        <span className="text-[9px] font-bold bg-amber-500 text-neutral-950 px-1.5 py-0.2 rounded font-mono">
                          ATIVA
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-400 truncate max-w-[280px]">{comp.legalName}</p>
                    <p className="text-[11px] font-mono text-neutral-400 mt-0.5">
                      CNPJ: {formatDocument(comp.document)}
                      {comp.stateRegistration ? ` · IE: ${comp.stateRegistration}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => onEditCompany(comp)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white transition-colors cursor-pointer"
                    title="Editar Empresa"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  {companies.length > 1 && (
                    <button
                      onClick={() => onDeleteCompany(comp.id)}
                      className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-red-400 transition-colors cursor-pointer"
                      title="Excluir Filial"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Contact and Location */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-2 border-t border-neutral-800/80">
                <div className="flex items-center gap-2 text-neutral-400 truncate">
                  <MapPin className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                  <span className="truncate">
                    {comp.address || 'Sem endereço'} · {comp.city}/{comp.state}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-neutral-400 truncate">
                  <Phone className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                  <span className="truncate">{comp.phone || comp.whatsapp || 'Sem telefone'}</span>
                </div>
                <div className="flex items-center gap-2 text-neutral-400 truncate">
                  <Mail className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                  <span className="truncate">{comp.email || 'Sem e-mail'}</span>
                </div>
                <div className="flex items-center gap-2 text-neutral-400 truncate">
                  <CreditCard className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                  <span className="truncate">Pix: {comp.pixKey || comp.document}</span>
                </div>
              </div>

              {/* Linked Users and Clients Badges */}
              {(() => {
                const linkedUsers = users.filter((u) => (u.companyIds || []).includes(comp.id));
                const linkedClients = clients.filter((c) => c.companyId === comp.id);

                return (
                  <div className="pt-2.5 border-t border-neutral-800/80 space-y-2 text-xs">
                    {/* Colaboradores Vinculados */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-neutral-400 font-semibold">
                        <span className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-amber-400" />
                          <span>Equipe & Colaboradores Vinculados:</span>
                        </span>
                        <span className="font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.2 rounded border border-amber-500/20">
                          {linkedUsers.length} membros
                        </span>
                      </div>
                      {linkedUsers.length > 0 ? (
                        <div className="flex flex-wrap gap-1 pl-5">
                          {linkedUsers.map((u) => (
                            <span
                              key={u.id}
                              className="text-[10px] bg-neutral-800/80 border border-neutral-700 text-neutral-300 px-2 py-0.5 rounded-md flex items-center gap-1"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              <span>{u.name}</span>
                              <span className="text-neutral-500 text-[9px]">({u.role})</span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[10px] text-neutral-500 pl-5 italic block">
                          Nenhum colaborador atribuído a esta filial
                        </span>
                      )}
                    </div>

                    {/* Clientes Atendidos */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-neutral-400 font-semibold">
                        <span className="flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-blue-400" />
                          <span>Clientes Atendidos pela Filial:</span>
                        </span>
                        <span className="font-mono text-blue-400 bg-blue-500/10 px-1.5 py-0.2 rounded border border-blue-500/20">
                          {linkedClients.length} contratos
                        </span>
                      </div>
                      {linkedClients.length > 0 ? (
                        <div className="flex flex-wrap gap-1 pl-5">
                          {linkedClients.map((cli) => (
                            <span
                              key={cli.id}
                              className="text-[10px] bg-blue-950/40 border border-blue-800/40 text-blue-300 px-2 py-0.5 rounded-md truncate max-w-[200px]"
                              title={cli.name}
                            >
                              {cli.tradeName || cli.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[10px] text-neutral-500 pl-5 italic block">
                          Nenhum cliente atribuído a esta filial
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Bottom Actions: Switch Active */}
              <div className="flex items-center justify-between pt-3 border-t border-neutral-800">
                <span className="text-[11px] text-neutral-500">
                  Validade orçamentos: {comp.defaultValidityDays || 15} dias
                </span>

                <div>
                  {isActive ? (
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-800/40">
                      <Check className="w-3.5 h-3.5" />
                      Empresa Ativa
                    </span>
                  ) : (
                    <button
                      onClick={() => onSetActiveCompany(comp.id)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-neutral-300 hover:text-amber-400 bg-neutral-800 hover:bg-neutral-700/80 px-3 py-1.5 rounded-lg border border-neutral-700 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Definir como Ativa</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredCompanies.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-neutral-800 p-12 text-center text-neutral-500">
            <Building2 className="w-8 h-8 mx-auto mb-2 text-neutral-600" />
            <p className="text-sm font-semibold text-neutral-400">Nenhuma empresa encontrada</p>
            <p className="text-xs text-neutral-600 mt-1">Cadastre uma nova filial para emissão de ordens e relatórios.</p>
          </div>
        )}
      </div>
    </div>
  );
};
