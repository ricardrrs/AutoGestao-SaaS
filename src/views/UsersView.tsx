import React, { useState } from 'react';
import { Client, Company, SystemUser, UserRole } from '../types';
import { storage } from '../services/storage';
import { downloadFile, formatDate, formatDateTime } from '../utils/formatters';
import {
  Users,
  Search,
  Plus,
  Shield,
  UserCheck,
  Mail,
  Phone,
  Building2,
  Edit2,
  Trash2,
  Download,
  CheckCircle2,
  Lock,
  Sparkles,
  Briefcase,
  MapPin,
  Check,
} from 'lucide-react';

interface UsersViewProps {
  users: SystemUser[];
  companies: Company[];
  clients?: Client[];
  currentUser: SystemUser;
  onNewUser: () => void;
  onEditUser: (user: SystemUser) => void;
  onDeleteUser: (id: string) => void;
}

export const UsersView: React.FC<UsersViewProps> = ({
  users,
  companies,
  clients = [],
  currentUser,
  onNewUser,
  onEditUser,
  onDeleteUser,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('all');
  const [selectedClientId, setSelectedClientId] = useState<string>('all');

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.department && u.department.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesRole = selectedRole === 'all' || u.role === selectedRole;
    const matchesStatus = selectedStatus === 'all' || u.status === selectedStatus;
    const matchesCompany =
      selectedCompanyId === 'all' || (u.companyIds || []).includes(selectedCompanyId);
    const matchesClient =
      selectedClientId === 'all' || (u.clientIds || []).includes(selectedClientId);

    return matchesSearch && matchesRole && matchesStatus && matchesCompany && matchesClient;
  });

  const handleExportCSV = () => {
    const csv = storage.exportUsersCSV();
    const date = new Date().toISOString().split('T')[0];
    downloadFile(csv, `usuarios-sistema-${date}.csv`, 'text/csv;charset=utf-8;');
  };

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return 'Administrador';
      case 'manager':
        return 'Gerente Operacional';
      case 'technician':
        return 'Técnico de Campo';
      case 'finance':
        return 'Financeiro';
      case 'operator':
        return 'Operador';
      default:
        return role;
    }
  };

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
      case 'manager':
        return 'bg-blue-500/20 text-blue-400 border border-blue-500/30';
      case 'technician':
        return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
      case 'finance':
        return 'bg-purple-500/20 text-purple-400 border border-purple-500/30';
      case 'operator':
        return 'bg-neutral-800 text-neutral-300 border border-neutral-700';
      default:
        return 'bg-neutral-800 text-neutral-300';
    }
  };

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === 'active').length;
  const techniciansCount = users.filter((u) => u.role === 'technician').length;
  const adminsCount = users.filter((u) => u.role === 'admin').length;

  return (
    <div className="space-y-2">
      <div className="page-toolbar space-y-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-100 flex items-center gap-2.5">
              <Users className="h-6 w-6 text-amber-400" />
              Usuários do Sistema
            </h1>
            <span className="text-xs bg-amber-500/15 text-amber-400 font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
              {totalUsers} cadastrados
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-1">
            Gestão de equipe interna, responsáveis técnicos, encarregados de obras e permissões de acesso locais
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-800/80 px-3.5 py-2 text-xs font-semibold text-neutral-200 hover:bg-neutral-700 hover:text-white transition-colors cursor-pointer"
            title="Exportar planilha de usuários"
          >
            <Download className="h-3.5 w-3.5 text-neutral-400" />
            <span>Exportar CSV</span>
          </button>

          <button
            onClick={onNewUser}
            className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-neutral-950 transition-colors hover:bg-amber-400 shadow-md cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Novo Usuário</span>
          </button>
        </div>
      </div>

      {/* Current Active User Banner */}
      <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-950/30 via-neutral-900 to-neutral-900 p-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-neutral-950 font-extrabold text-base flex items-center justify-center shrink-0 shadow-md">
            {currentUser.name
              .split(' ')
              .map((n) => n[0])
              .slice(0, 2)
              .join('')}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                Usuário Conectado no Navegador
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <h2 className="text-sm font-bold text-neutral-100 mt-0.5">
              {currentUser.name} <span className="text-neutral-400 font-normal">({currentUser.email})</span>
            </h2>
            <p className="text-xs text-neutral-400">
              Cargo: <strong className="text-neutral-200">{getRoleLabel(currentUser.role)}</strong> · Setor: {currentUser.department || 'Geral'}
            </p>
          </div>
        </div>

        <div className="text-xs text-neutral-400 sm:text-right">
          <span className="block text-[11px] text-neutral-500">Documentos e RDOs são emitidos com a assinatura deste perfil.</span>
          <span className="text-neutral-400 text-[11px]">Para trocar de usuário, encerre a sessão pelo menu lateral e faça login.</span>
        </div>
      </div>

      {/* KPI Cards Strip */}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/80 p-4">
          <span className="text-xs font-semibold text-neutral-400">Total de Usuários</span>
          <p className="text-2xl font-bold font-mono text-neutral-100 mt-1">{totalUsers}</p>
          <span className="text-[10px] text-neutral-500">Membros da equipe cadastrados</span>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/80 p-4">
          <span className="text-xs font-semibold text-neutral-400">Usuários Ativos</span>
          <p className="text-2xl font-bold font-mono text-emerald-400 mt-1">{activeUsers}</p>
          <span className="text-[10px] text-neutral-500">Com acesso liberado ao sistema</span>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/80 p-4">
          <span className="text-xs font-semibold text-neutral-400">Técnicos & Campo</span>
          <p className="text-2xl font-bold font-mono text-blue-400 mt-1">{techniciansCount}</p>
          <span className="text-[10px] text-neutral-500">Emissão de RDO, DHT e Medições</span>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900/80 p-4">
          <span className="text-xs font-semibold text-neutral-400">Administradores</span>
          <p className="text-2xl font-bold font-mono text-amber-400 mt-1">{adminsCount}</p>
          <span className="text-[10px] text-neutral-500">Gestão geral e financeira</span>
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
            placeholder="Buscar usuário por nome, e-mail ou setor..."
            className="w-full rounded-xl border border-neutral-800 bg-neutral-900/90 pl-10 pr-4 py-2 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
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

          <select
            value={selectedClientId}
            onChange={(e) => setSelectedClientId(e.target.value)}
            className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-300 focus:border-amber-500 focus:outline-none cursor-pointer max-w-[200px] truncate"
          >
            <option value="all">Todos os Clientes ({clients.length})</option>
            {clients.map((cli) => (
              <option key={cli.id} value={cli.id}>
                {cli.name}
              </option>
            ))}
          </select>

          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-300 focus:border-amber-500 focus:outline-none cursor-pointer"
          >
            <option value="all">Todos os Cargos</option>
            <option value="admin">Administrador</option>
            <option value="manager">Gerente Operacional</option>
            <option value="technician">Técnico de Campo</option>
            <option value="finance">Financeiro</option>
            <option value="operator">Operador</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-xs text-neutral-300 focus:border-amber-500 focus:outline-none cursor-pointer"
          >
            <option value="all">Todos os Status</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
          </select>
        </div>
      </div>

      {/* Users Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
        {filteredUsers.map((user) => {
          const isCurrent = user.id === currentUser.id;
          const assignedCompanies = companies.filter((c) => (user.companyIds || []).includes(c.id));
          const isAllCompanies = assignedCompanies.length === companies.length;

          const assignedClients = clients.filter((c) => (user.clientIds || []).includes(c.id));
          const isAllClients =
            !user.clientIds ||
            user.clientIds.length >= clients.length ||
            (user.role === 'admin' && assignedClients.length === 0);

          return (
            <div
              key={user.id}
              className={`rounded-2xl border p-5 space-y-4 transition-all relative ${
                isCurrent
                  ? 'border-amber-500/50 bg-neutral-900/90 shadow-md ring-1 ring-amber-500/20'
                  : 'border-neutral-800 bg-neutral-900/60 hover:border-neutral-700'
              }`}
            >
              {/* Card Header: Avatar + Info + Role Badge */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl font-bold flex items-center justify-center shrink-0 text-sm shadow-sm ${
                      isCurrent
                        ? 'bg-amber-500 text-neutral-950 font-extrabold'
                        : 'bg-neutral-800 text-neutral-200 border border-neutral-700'
                    }`}
                  >
                    {user.name
                      .split(' ')
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join('')}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-neutral-100">{user.name}</h3>
                      {isCurrent && (
                        <span className="text-[9px] font-bold bg-amber-500 text-neutral-950 px-1.5 py-0.2 rounded font-mono">
                          VOCÊ
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-400">{user.department || 'Operações Gerais'}</p>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${getRoleBadgeColor(user.role)}`}>
                    {getRoleLabel(user.role)}
                  </span>
                  <span
                    className={`text-[9px] font-semibold px-1.5 py-0.2 rounded ${
                      user.status === 'active'
                        ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/40'
                        : 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                    }`}
                  >
                    {user.status === 'active' ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>

              {/* Contact Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-neutral-300 pt-1 border-t border-neutral-800/80">
                <div className="flex items-center gap-2 text-neutral-400 truncate">
                  <Mail className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                  <span className="truncate">{user.email}</span>
                </div>
                {user.phone && (
                  <div className="flex items-center gap-2 text-neutral-400 truncate">
                    <Phone className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                    <span className="truncate">{user.phone}</span>
                  </div>
                )}
              </div>

              {/* Permissions & Bindings Badges */}
              <div className="space-y-2.5 pt-2 border-t border-neutral-800/80 text-xs">
                {/* Permissões rápidas */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-neutral-500 uppercase font-semibold">Acessos:</span>
                  {user.permissions?.canManageFinancial && (
                    <span className="text-[10px] bg-neutral-800 text-neutral-300 px-1.5 py-0.5 rounded">
                      Financeiro
                    </span>
                  )}
                  {user.permissions?.canSignTechnicalReports && (
                    <span className="text-[10px] bg-neutral-800 text-neutral-300 px-1.5 py-0.5 rounded">
                      RDO & Assinatura
                    </span>
                  )}
                  {user.permissions?.canApproveQuotes && (
                    <span className="text-[10px] bg-neutral-800 text-neutral-300 px-1.5 py-0.5 rounded">
                      Propostas
                    </span>
                  )}
                  {user.permissions?.canManageUsers && (
                    <span className="text-[10px] bg-neutral-800 text-neutral-300 px-1.5 py-0.5 rounded">
                      Usuários
                    </span>
                  )}
                </div>

                {/* Vínculo Empresas / Filiais */}
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-400">
                    <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Filiais Vinculadas:</span>
                    {isAllCompanies ? (
                      <span className="text-[10px] font-normal text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                        Todas as Unidades ({assignedCompanies.length})
                      </span>
                    ) : (
                      <span className="text-[10px] font-normal text-neutral-400">
                        {assignedCompanies.length} de {companies.length}
                      </span>
                    )}
                  </div>
                  {!isAllCompanies && (
                    <div className="flex flex-wrap gap-1 pl-5">
                      {assignedCompanies.map((c) => (
                        <span
                          key={c.id}
                          className="text-[10px] bg-neutral-800/80 border border-neutral-700 text-neutral-300 px-2 py-0.5 rounded-md"
                        >
                          {c.name} {c.city ? `(${c.city})` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Vínculo Carteira de Clientes */}
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-400">
                    <Briefcase className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span>Carteira de Clientes:</span>
                    {isAllClients ? (
                      <span className="text-[10px] font-normal text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-500/20">
                        Acesso Global ({clients.length} clientes)
                      </span>
                    ) : (
                      <span className="text-[10px] font-normal text-neutral-400">
                        {assignedClients.length} atribuídos
                      </span>
                    )}
                  </div>
                  {!isAllClients && assignedClients.length > 0 && (
                    <div className="flex flex-wrap gap-1 pl-5">
                      {assignedClients.slice(0, 3).map((cli) => (
                        <span
                          key={cli.id}
                          className="text-[10px] bg-blue-950/40 border border-blue-800/40 text-blue-300 px-2 py-0.5 rounded-md truncate max-w-[170px]"
                          title={cli.name}
                        >
                          {cli.tradeName || cli.name}
                        </span>
                      ))}
                      {assignedClients.length > 3 && (
                        <span className="text-[10px] text-neutral-500 px-1 py-0.5">
                          +{assignedClients.length - 3} mais
                        </span>
                      )}
                    </div>
                  )}
                  {!isAllClients && assignedClients.length === 0 && (
                    <span className="text-[10px] text-neutral-500 pl-5 italic block">
                      Nenhum cliente vinculado especificamente
                    </span>
                  )}
                </div>
              </div>

              {/* Card Actions */}
              <div className="flex items-center justify-between pt-2 border-t border-neutral-800 text-xs">
                <div>
                  {isCurrent ? (
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-800/40">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Sessão Conectada</span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-neutral-500 font-mono">
                      {user.lastLogin ? `Acesso: ${formatDate(user.lastLogin)}` : 'Acesso via senha'}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onEditUser(user)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-white transition-colors cursor-pointer"
                    title="Editar Usuário"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  {!isCurrent && (
                    <button
                      onClick={() => onDeleteUser(user.id)}
                      className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-800 hover:text-red-400 transition-colors cursor-pointer"
                      title="Excluir Usuário"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredUsers.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-neutral-800 p-12 text-center text-neutral-500">
            <Users className="w-8 h-8 mx-auto mb-2 text-neutral-600" />
            <p className="text-sm font-semibold text-neutral-400">Nenhum usuário encontrado</p>
            <p className="text-xs text-neutral-600 mt-1">Tente ajustar os filtros de busca ou cadastre um novo membro.</p>
          </div>
        )}
      </div>
    </div>
  );
};
