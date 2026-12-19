import React, { useState } from 'react';
import { Client, Company, Quote, SystemUser, WorkOrder } from '../types';
import { storage } from '../services/storage';
import { createWhatsAppLink, downloadFile, formatCurrency, formatDate, formatDocument } from '../utils/formatters';
import {
  Search,
  Plus,
  MessageSquare,
  Edit2,
  Trash2,
  Phone,
  MapPin,
  Building2,
  User,
  Wrench,
  Download,
  Eye,
  FileText,
  DollarSign,
  Tag,
  CheckCircle2,
  X,
  Briefcase,
  UserCheck,
} from 'lucide-react';

interface ClientsViewProps {
  clients: Client[];
  companies?: Company[];
  users?: SystemUser[];
  workOrders: WorkOrder[];
  quotes?: Quote[];
  onNewClient: () => void;
  onEditClient: (client: Client) => void;
  onDeleteClient: (id: string) => void;
  onNewWorkOrderForClient: (client: Client) => void;
}

export const ClientsView: React.FC<ClientsViewProps> = ({
  clients,
  companies = [],
  users = [],
  workOrders,
  quotes = [],
  onNewClient,
  onEditClient,
  onDeleteClient,
  onNewWorkOrderForClient,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'pj' | 'pf'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('all');
  const [selectedUserId, setSelectedUserId] = useState<string>('all');
  const [selectedClientDetail, setSelectedClientDetail] = useState<Client | null>(null);

  const filteredClients = clients.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.tradeName && c.tradeName.toLowerCase().includes(searchTerm.toLowerCase())) ||
      c.document.includes(searchTerm) ||
      c.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm) ||
      (c.contactPerson && c.contactPerson.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (c.segment && c.segment.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesType = typeFilter === 'all' || c.type === typeFilter;
    const matchesStatus = statusFilter === 'all' || (c.status || 'active') === statusFilter;
    const matchesCompany =
      selectedCompanyId === 'all' || c.companyId === selectedCompanyId;
    const matchesUser =
      selectedUserId === 'all' || c.assignedUserId === selectedUserId;

    return matchesSearch && matchesType && matchesStatus && matchesCompany && matchesUser;
  });

  const handleExportCSV = () => {
    const csv = storage.exportClientsCSV();
    const date = new Date().toISOString().split('T')[0];
    downloadFile(csv, `clientes-crm-${date}.csv`, 'text/csv;charset=utf-8;');
  };

  const totalClients = clients.length;
  const pjCount = clients.filter((c) => c.type === 'pj').length;
  const pfCount = clients.filter((c) => c.type === 'pf').length;
  const activeCount = clients.filter((c) => (c.status || 'active') === 'active').length;

  return (
    <div className="space-y-2">
      <div className="page-toolbar space-y-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-100 flex items-center gap-2.5">
              <Building2 className="h-6 w-6 text-amber-400" />
              Gestão de Clientes (CRM)
            </h1>
            <span className="text-xs bg-amber-500/15 text-amber-400 font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
              {totalClients} clientes
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-1">
            Histórico completo de clientes, contratos atendidos, dados fiscais, interlocutores técnicos e faturamento
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2 text-xs font-semibold text-neutral-200 hover:bg-neutral-700 hover:text-white transition-colors cursor-pointer"
            title="Exportar planilha de clientes"
          >
            <Download className="h-3.5 w-3.5 text-neutral-400" />
            <span>Exportar CSV</span>
          </button>

          <button
            onClick={onNewClient}
            className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-neutral-950 transition-colors hover:bg-amber-400 shadow-md cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Novo Cliente</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/80 p-4">
          <span className="text-xs font-semibold text-neutral-400">Total na Carteira</span>
          <p className="text-2xl font-bold font-mono text-neutral-100 mt-1">{totalClients}</p>
          <span className="text-[10px] text-neutral-500">Clientes cadastrados na base</span>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/80 p-4">
          <span className="text-xs font-semibold text-neutral-400">Clientes Ativos</span>
          <p className="text-2xl font-bold font-mono text-emerald-400 mt-1">{activeCount}</p>
          <span className="text-[10px] text-neutral-500">Habilitados para novas OS</span>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/80 p-4">
          <span className="text-xs font-semibold text-neutral-400">Empresas (PJ)</span>
          <p className="text-2xl font-bold font-mono text-amber-400 mt-1">{pjCount}</p>
          <span className="text-[10px] text-neutral-500">Plantas industriais e comerciais</span>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/80 p-4">
          <span className="text-xs font-semibold text-neutral-400">Pessoas Físicas (PF)</span>
          <p className="text-2xl font-bold font-mono text-blue-400 mt-1">{pfCount}</p>
          <span className="text-[10px] text-neutral-500">Contratos particulares e autônomos</span>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por razão social, nome fantasia, CNPJ/CPF, segmento, cidade ou responsável..."
            className="w-full rounded-xl border border-neutral-800 bg-neutral-900/90 pl-10 pr-4 py-2 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {companies.length > 0 && (
            <select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-300 focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="all">Todas as Filiais ({companies.length})</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          {users.length > 0 && (
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-300 focus:border-amber-500 focus:outline-none cursor-pointer max-w-[200px] truncate"
            >
              <option value="all">Todos os Responsáveis ({users.length})</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1 bg-neutral-900 border border-neutral-800 p-1 rounded-xl">
            {[
              { id: 'all', label: 'Todos' },
              { id: 'pj', label: 'PJ (Empresas)' },
              { id: 'pf', label: 'PF (Física)' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setTypeFilter(tab.id as any)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  typeFilter === tab.id
                    ? 'bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-300 focus:border-amber-500 focus:outline-none cursor-pointer"
          >
            <option value="all">Todos os Status</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
          </select>
        </div>
      </div>

      {/* Clients Cards Grid */}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredClients.map((client) => {
          const clientOrders = workOrders.filter((w) => w.clientId === client.id);
          const activeOrders = clientOrders.filter((w) => w.status === 'in_progress' || w.status === 'pending');
          const totalSpent = clientOrders.reduce((acc, w) => acc + w.totalPrice, 0);

          const assignedCompany = companies.find((co) => co.id === client.companyId);
          const assignedUser = users.find((u) => u.id === client.assignedUserId);

          return (
            <div
              key={client.id}
              className="rounded-2xl border border-neutral-800 bg-neutral-900/70 p-5 flex flex-col justify-between hover:border-neutral-700 transition-all space-y-4"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 rounded-xl bg-neutral-800 text-amber-400 shrink-0 mt-0.5 border border-neutral-700">
                      {client.type === 'pj' ? <Building2 className="h-5 w-5" /> : <User className="h-5 w-5" />}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-neutral-100 leading-snug">{client.name}</h3>
                      {client.tradeName && (
                        <p className="text-xs text-amber-400/90 font-medium">{client.tradeName}</p>
                      )}
                      <div className="text-[11px] font-mono text-neutral-400 mt-0.5">
                        {client.type.toUpperCase()} · {formatDocument(client.document)}
                        {client.stateRegistration ? ` · IE: ${client.stateRegistration}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => setSelectedClientDetail(client)}
                      title="Visão 360 do Cliente"
                      className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => onEditClient(client)}
                      title="Editar Cliente"
                      className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Deseja excluir o cliente ${client.name}?`)) {
                          onDeleteClient(client.id);
                        }
                      }}
                      title="Excluir Cliente"
                      className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Badges / Segment & Bindings */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2">
                  {client.segment && (
                    <span className="text-[10px] font-medium bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded-md border border-neutral-700 flex items-center gap-1">
                      <Tag className="w-3 h-3 text-amber-400" />
                      {client.segment}
                    </span>
                  )}
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                      (client.status || 'active') === 'active'
                        ? 'bg-emerald-950/50 text-emerald-400 border-emerald-800/40'
                        : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                    }`}
                  >
                    {(client.status || 'active') === 'active' ? 'Ativo' : 'Inativo'}
                  </span>

                  {assignedCompany && (
                    <span
                      className="text-[10px] font-medium bg-amber-500/10 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-md flex items-center gap-1"
                      title={`Empresa vinculada: ${assignedCompany.name}`}
                    >
                      <Building2 className="w-3 h-3 text-amber-400" />
                      <span>{assignedCompany.name}</span>
                    </span>
                  )}

                  {assignedUser && (
                    <span
                      className="text-[10px] font-medium bg-blue-500/10 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded-md flex items-center gap-1"
                      title={`Responsável técnico/comercial: ${assignedUser.name}`}
                    >
                      <User className="w-3 h-3 text-blue-400" />
                      <span>Resp: {assignedUser.name}</span>
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="mt-3 space-y-1.5 text-xs text-neutral-300 pt-2 border-t border-neutral-800/80">
                  {client.contactPerson && (
                    <div className="flex items-center gap-2 text-neutral-300">
                      <span className="text-[10px] uppercase font-semibold text-neutral-500">Contato:</span>
                      <span className="font-medium text-neutral-200">{client.contactPerson}</span>
                      {client.contactRole && (
                        <span className="text-neutral-400 text-[11px]">({client.contactRole})</span>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-neutral-400">
                    <MapPin className="h-3.5 w-3.5 text-neutral-500 shrink-0" />
                    <span className="truncate">
                      {client.address ? `${client.address}, ${client.city}/${client.state}` : `${client.city}/${client.state}`}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-neutral-400 pt-0.5">
                    {client.phone && (
                      <span className="flex items-center gap-1.5 text-[11px]">
                        <Phone className="h-3 w-3 text-neutral-500" />
                        {client.phone}
                      </span>
                    )}
                    {client.email && (
                      <span className="text-neutral-400 truncate text-[11px]">{client.email}</span>
                    )}
                  </div>

                  {client.requesters && client.requesters.length > 0 && (
                    <div className="mt-2.5 p-2 rounded-lg bg-neutral-950/60 border border-neutral-800/80 flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <UserCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="font-semibold text-neutral-300 shrink-0">
                          {client.requesters.length} {client.requesters.length === 1 ? 'Solicitante' : 'Solicitantes'}:
                        </span>
                        <span className="text-neutral-400 truncate">
                          {client.requesters.map((r) => r.name).join(', ')}
                        </span>
                      </div>
                    </div>
                  )}

                  {client.notes && (
                    <p className="mt-2 text-[11px] text-neutral-400 bg-neutral-950/60 p-2.5 rounded-xl border border-neutral-800/80 line-clamp-2">
                      {client.notes}
                    </p>
                  )}
                </div>
              </div>

              {/* Bottom Strip: Work Order Stats & Quick Actions */}
              <div className="pt-3 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-neutral-400 text-xs">
                    <strong className="text-neutral-100">{clientOrders.length}</strong> OS atendidas
                  </span>
                  {activeOrders.length > 0 && (
                    <span className="text-amber-400 font-bold bg-amber-500/10 px-1.5 py-0.2 rounded text-[10px]">
                      {activeOrders.length} ativa
                    </span>
                  )}
                  {totalSpent > 0 && (
                    <span className="text-[11px] font-mono text-emerald-400 hidden sm:inline">
                      · {formatCurrency(totalSpent)}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {client.whatsapp && (
                    <a
                      href={createWhatsAppLink(client.whatsapp, `Olá ${client.contactPerson || client.name}, somos da ${storage.getCompany().name}. Entramos em contato referente aos serviços e manutenções em sua planta.`)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 rounded-lg bg-emerald-950/40 border border-emerald-800/50 px-2.5 py-1 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-900/60 transition-colors cursor-pointer"
                    >
                      <MessageSquare className="h-3 w-3" />
                      WhatsApp
                    </a>
                  )}

                  <button
                    onClick={() => onNewWorkOrderForClient(client)}
                    className="flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 text-[11px] font-semibold text-amber-400 hover:bg-amber-500/25 transition-colors cursor-pointer"
                  >
                    <Wrench className="h-3 w-3" />
                    + Nova OS
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filteredClients.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-neutral-800 p-12 text-center text-neutral-500">
            <Building2 className="w-8 h-8 mx-auto mb-2 text-neutral-600" />
            <p className="text-sm font-semibold text-neutral-400">Nenhum cliente encontrado</p>
            <p className="text-xs text-neutral-600 mt-1">Ajuste os filtros ou cadastre um novo cliente no sistema.</p>
          </div>
        )}
      </div>

      {/* Client 360 Detail Modal */}
      {selectedClientDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="relative my-6 w-full max-w-3xl rounded-2xl border border-neutral-800 bg-neutral-900 shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-neutral-800 px-6 py-4 bg-neutral-950/60">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-neutral-100">{selectedClientDetail.name}</h2>
                  <p className="text-xs text-neutral-400 font-mono">
                    {formatDocument(selectedClientDetail.document)} {selectedClientDetail.tradeName ? `· ${selectedClientDetail.tradeName}` : ''}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedClientDetail(null)}
                className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-6 max-h-[calc(85vh-120px)] overflow-y-auto text-xs">
              {/* Summary KPIs */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3.5">
                  <span className="text-[11px] text-neutral-400">Total Ordens de Serviço</span>
                  <p className="text-xl font-bold font-mono text-neutral-100 mt-0.5">
                    {workOrders.filter((w) => w.clientId === selectedClientDetail.id).length}
                  </p>
                </div>

                <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3.5">
                  <span className="text-[11px] text-neutral-400">Total Faturado Histórico</span>
                  <p className="text-xl font-bold font-mono text-emerald-400 mt-0.5">
                    {formatCurrency(
                      workOrders
                        .filter((w) => w.clientId === selectedClientDetail.id)
                        .reduce((sum, w) => sum + w.totalPrice, 0)
                    )}
                  </p>
                </div>

                <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-3.5">
                  <span className="text-[11px] text-neutral-400">Status Cadastral</span>
                  <p className="text-sm font-bold text-amber-400 mt-1">
                    {(selectedClientDetail.status || 'active') === 'active' ? 'Ativo / Regular' : 'Inativo'}
                  </p>
                </div>
              </div>

              {/* Contact & Registration Data */}
              <div className="rounded-xl border border-neutral-800 bg-neutral-950/50 p-4 space-y-2">
                <h3 className="font-bold text-neutral-200 uppercase tracking-wide text-[11px]">
                  Ficha Cadastral & Contatos
                </h3>
                <div className="grid grid-cols-2 gap-3 text-neutral-300">
                  <div>
                    <span className="text-neutral-500 block text-[10px]">Interlocutor Técnico:</span>
                    <span className="font-semibold">{selectedClientDetail.contactPerson || 'Não informado'}</span>
                    {selectedClientDetail.contactRole && (
                      <span className="text-neutral-400 block text-[11px]">{selectedClientDetail.contactRole}</span>
                    )}
                  </div>
                  <div>
                    <span className="text-neutral-500 block text-[10px]">Telefone & WhatsApp:</span>
                    <span>{selectedClientDetail.phone || 'Sem telefone'} · {selectedClientDetail.whatsapp}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block text-[10px]">E-mail Comercial:</span>
                    <span>{selectedClientDetail.email || 'Sem e-mail'}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block text-[10px]">Local de Atendimento:</span>
                    <span>{selectedClientDetail.address}, {selectedClientDetail.city}/{selectedClientDetail.state}</span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block text-[10px]">Filial Vinculada:</span>
                    <span className="font-semibold text-amber-400">
                      {companies.find((c) => c.id === selectedClientDetail.companyId)?.name || 'Não vinculada'}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 block text-[10px]">Responsável Técnico / Comercial:</span>
                    <span className="font-semibold text-blue-400">
                      {users.find((u) => u.id === selectedClientDetail.assignedUserId)?.name || 'Não atribuído'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Work Orders List */}
              <div className="space-y-2">
                <h3 className="font-bold text-neutral-200 uppercase tracking-wide text-[11px]">
                  Histórico de Ordens de Serviço (OS)
                </h3>
                <div className="space-y-2">
                  {workOrders
                    .filter((w) => w.clientId === selectedClientDetail.id)
                    .map((os) => (
                      <div
                        key={os.id}
                        className="p-3 rounded-xl border border-neutral-800 bg-neutral-950 flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-amber-400">{os.id}</span>
                            <span className="font-semibold text-neutral-200">{os.title}</span>
                          </div>
                          <p className="text-[11px] text-neutral-400 mt-0.5">
                            Início: {formatDate(os.startDate)} · Técnico: {os.technician}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="font-mono font-bold text-neutral-100">{formatCurrency(os.totalPrice)}</span>
                          <span className="block text-[10px] text-neutral-400 uppercase">{os.status}</span>
                        </div>
                      </div>
                    ))}

                  {workOrders.filter((w) => w.clientId === selectedClientDetail.id).length === 0 && (
                    <p className="text-neutral-500 italic py-2">Nenhuma Ordem de Serviço registrada para este cliente.</p>
                  )}
                </div>
              </div>

              {/* Close Button */}
              <div className="flex justify-end pt-2 border-t border-neutral-800">
                <button
                  onClick={() => setSelectedClientDetail(null)}
                  className="rounded-xl bg-neutral-800 hover:bg-neutral-700 px-4 py-2 text-xs font-semibold text-neutral-200 transition-colors cursor-pointer"
                >
                  Fechar Visão 360
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
