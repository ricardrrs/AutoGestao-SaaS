import React, { useState } from 'react';
import { Company, CompanyProfile, SystemUser } from '../types';
import { canUserAccessTab, canUserCreateWorkOrder, getRoleInfo } from '../utils/permissions';
import {
  LayoutDashboard,
  Wrench,
  Camera,
  Clock,
  FileSpreadsheet,
  FileText,
  FileBarChart2,
  Users,
  DollarSign,
  Tag,
  Boxes,
  FileStack,
  Settings,
  Plus,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Download,
  Building2,
  X,
  UserCheck,
  Check,
  ChevronDown,
  CreditCard,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  company: CompanyProfile;
  companies?: Company[];
  currentUser?: SystemUser;
  onSelectCompany?: (id: string) => void;
  onLogout: () => void;
  counts: {
    workOrders: number;
    dailyReports: number;
    timeSheets: number;
    measurementBulletins: number;
    quotes: number;
    clients?: number;
    users?: number;
    companies?: number;
  };
  onNewWorkOrder: () => void;
  onBackupDownload: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  isCollapsed,
  onToggleCollapse,
  company,
  companies = [],
  currentUser,
  onSelectCompany,
  onLogout,
  counts,
  onNewWorkOrder,
  onBackupDownload,
  isMobileOpen,
  onCloseMobile,}) => {
  const [showCompanyMenu, setShowCompanyMenu] = useState(false);

  const canCreateOS = canUserCreateWorkOrder(currentUser);
  const roleInfo = getRoleInfo(currentUser?.role);

  // Navigation sections with descriptive labels and counts
  const rawNavSections = [
    {
      group: 'Visão Geral',
      items: [
        {
          id: 'dashboard',
          label: 'Painel Geral',
          shortLabel: 'Painel',
          icon: LayoutDashboard,
          description: 'KPIs e Visão Consolidada',
        },
      ],
    },
    {
      group: 'Operacional Técnico',
      items: [
        {
          id: 'workOrders',
          label: 'Ordens de Serviço',
          shortLabel: 'OS',
          icon: Wrench,
          count: counts.workOrders,
          badgeColor: 'bg-[#0070f2]/20 text-[#0070f2] ',
          description: 'Gerenciamento de Execuções',
        },
        {
          id: 'dailyReports',
          label: 'Diário de Obra (RDO)',
          shortLabel: 'RDO',
          icon: Camera,
          count: counts.dailyReports,
          badgeColor: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
          description: 'Relatórios com Fotos e Clima',
        },
        {
          id: 'timeSheets',
          label: 'Horas Trabalhadas (DHT)',
          shortLabel: 'DHT',
          icon: Clock,
          count: counts.timeSheets,
          badgeColor: 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30',
          description: 'Apontamento de Homem-Hora',
        },
        {
          id: 'measurementBulletins',
          label: 'Boletim de Medição (BM)',
          shortLabel: 'BM',
          icon: FileSpreadsheet,
          count: counts.measurementBulletins,
          badgeColor: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
          description: 'Medições e Retenções',
        },
      ],
    },
    {
      group: 'Comercial & Financeiro',
      items: [
        {
          id: 'quotes',
          label: 'Orçamentos & Propostas',
          shortLabel: 'Propostas',
          icon: FileText,
          count: counts.quotes,
          badgeColor: 'bg-neutral-800 text-[#556b82] ',
          description: 'Propostas e Conversões',
        },
        {
          id: 'managerialReport',
          label: 'Relatório Gerencial',
          shortLabel: 'Gerencial',
          icon: FileBarChart2,
          description: 'Filtros e PDF gerencial',
        },
        {
          id: 'clients',
          label: 'Clientes (CRM)',
          shortLabel: 'Clientes',
          icon: Building2,
          count: counts.clients,
          badgeColor: 'bg-neutral-800 text-[#6a6d70] ',
          description: 'Base de Contatos e Empresas',
        },
        {
          id: 'contracts',
          label: 'Contratos e Preços',
          shortLabel: 'Contratos',
          icon: FileStack,
          description: 'Tabela de preços por contrato',
        },
        {
          id: 'equipmentTags',
          label: 'TAGs do cliente',
          shortLabel: 'TAGs',
          icon: Boxes,
          description: 'Vasos, tanques, linhas, trocadores',
        },
        {
          id: 'teamMembers',
          label: 'Funcionários / Equipe',
          shortLabel: 'Equipe',
          icon: Users,
          description: 'Membros vinculados à mão de obra (hh)',
        },
        {
          id: 'financial',
          label: 'Financeiro & Fluxo',
          shortLabel: 'Financeiro',
          icon: DollarSign,
          description: 'Contas, DRE e Saldo',
        },
        {
          id: 'services',
          label: 'Catálogo de Serviços',
          shortLabel: 'Serviços',
          icon: Tag,
          description: 'Serviços e Mão de Obra',
        },
      ],
    },
    {
      group: 'Configuração & Equipe',
      items: [
        {
          id: 'companies',
          label: 'Empresas & Filiais',
          shortLabel: 'Empresas',
          icon: Building2,
          count: companies.length > 0 ? companies.length : counts.companies,
          badgeColor: 'bg-neutral-800 text-[#556b82] ',
          description: 'Matriz, Filiais e CNPJs',
        },
        {
          id: 'users',
          label: 'Usuários do Sistema',
          shortLabel: 'Usuários',
          icon: Users,
          count: counts.users,
          badgeColor: 'bg-neutral-800 text-[#556b82] ',
          description: 'Equipe, Perfis e Acesso',
        },
        {
          id: 'settings',
          label: 'Ajustes & Backup',
          shortLabel: 'Ajustes',
          icon: Settings,
          description: 'Logotipo, CNPJ e Backups',
        },
        {
          id: 'billing',
          label: 'Assinatura & Planos',
          shortLabel: 'Planos',
          icon: CreditCard,
          description: 'Cobrança mensal e trial',
        },
      ],
    },
  ];

  // Strictly filter navigation sections based on current user role and permissions
  // billing é liberado para admin / owner (SaaS)
  const navSections = rawNavSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        if (item.id === 'billing') {
          const role = (currentUser?.role || '').toLowerCase();
          return role === 'admin' || role === 'manager' || !!(currentUser as any)?.isOwner;
        }
        return canUserAccessTab(currentUser, item.id);
      }),
    }))
    .filter((section) => section.items.length > 0);

  // Component content that can be reused for Desktop Sidebar and Mobile Drawer
  const renderSidebarContent = (mobile = false) => {
    return (
      <div className="flex flex-col h-full bg-white text-[#32363a]">
        {mobile && (
          <div className="flex items-center justify-between px-3 py-2 border-b border-[#eaecee]">
            <span className="text-xs font-semibold text-[#6a6d70] uppercase tracking-wide">Menu</span>
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1.5 rounded-lg text-[#6a6d70] hover:bg-[#eaecee]"
              title="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <nav className="flex-1 overflow-y-auto px-1 py-2">
          {navSections.map((section, sIdx) => (
            <div key={section.group || sIdx} className="mb-2">
              {section.group && (
                <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#6a6d70]">
                  {section.group}
                </div>
              )}
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        if (mobile) onCloseMobile();
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors border-0 outline-none rounded-none ${
                        isActive
                          ? 'bg-[#e8f3ff] text-[#0070f2] font-semibold'
                          : 'text-[#32363a] hover:bg-[#f5f6f7]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#0070f2]' : 'text-[#6a6d70]'}`} />
                      <span className="truncate flex-1">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>
    );
  };


  return (
    <>
      {/* Menu lateral (drawer) — abre pelo botão do shell na Home */}
      {isMobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex" data-mobile-nav>
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px] transition-opacity"
            onClick={onCloseMobile}
            aria-hidden
          />
          <div className="relative w-[min(16.5rem,92vw)] max-w-[92vw] bg-white h-full shadow-2xl border-r border-[#d9dde1] z-10 flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] animate-in slide-in-from-left duration-200">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
};
