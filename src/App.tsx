/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { storage } from './services/storage';
import {
  Client,
  Company,
  CompanyProfile,
  DailyReport,
  MeasurementBulletin,
  Quote,
  QuoteStatus,
  Contract,
  ServiceItem,
  SystemUser,
  TimeSheetReport,
  Transaction,
  WorkOrder,
  OSStatus,
} from './types';
import { DashboardView } from './views/DashboardView';
import { WorkOrdersView } from './views/WorkOrdersView';
import { DailyReportsView } from './views/DailyReportsView';
import { TimeSheetsView } from './views/TimeSheetsView';
import { MeasurementBulletinsView } from './views/MeasurementBulletinsView';
import { QuotesView } from './views/QuotesView';
import { ClientsView } from './views/ClientsView';
import { CompaniesView } from './views/CompaniesView';
import { UsersView } from './views/UsersView';
import { FinancialView } from './views/FinancialView';
import { ManagerialReportView } from './views/ManagerialReportView';
import type { ManagerialRow, ManagerialFilters } from './views/ManagerialReportView';
import { ServicesView } from './views/ServicesView';
import { ContractsView } from './views/ContractsView';
import { EquipmentTagsView } from './views/EquipmentTagsView';
import { TeamMembersView } from './views/TeamMembersView';
import { SettingsView, applyAppTheme, readStoredTheme, type AppThemeId } from './views/SettingsView';
import { LoginView } from './views/LoginView';
import { SignupView } from './views/SignupView';
import { PlatformLoginView } from './views/PlatformLoginView';
import { PlatformAdminView } from './views/PlatformAdminView';
import { platformApi, getPlatformToken, setPlatformToken } from './services/platformApi';
import { BillingView } from './views/BillingView';
import { SubscriptionBanner } from './components/SubscriptionBanner';
import { sqliteService } from './services/sqliteService';
import { WorkOrderModal } from './components/WorkOrderModal';
import { DailyReportModal } from './components/DailyReportModal';
import { TimeSheetModal } from './components/TimeSheetModal';
import { MeasurementBulletinModal } from './components/MeasurementBulletinModal';
import { QuoteModal } from './components/QuoteModal';
import { ClientModal } from './components/ClientModal';
import { CompanyModal } from './components/CompanyModal';
import { UserModal } from './components/UserModal';
import { TransactionModal } from './components/TransactionModal';
import { ServiceModal } from './components/ServiceModal';
import { ContractModal } from './components/ContractModal';
import { EquipmentTagModal } from './components/EquipmentTagModal';
import { LaunchAssetModal } from './components/LaunchAssetModal';
import { TeamMemberModal } from './components/TeamMemberModal';
import { WorkOrderPrintModal } from './components/WorkOrderPrintModal';
import { DailyReportPrintModal } from './components/DailyReportPrintModal';
import { DailyReportPhotoPrintModal } from './components/DailyReportPhotoPrintModal';
import { TimeSheetPrintModal } from './components/TimeSheetPrintModal';
import { MeasurementBulletinPrintModal } from './components/MeasurementBulletinPrintModal';
import { QuotePrintModal } from './components/QuotePrintModal';
import { ManagerialReportPrintModal } from './components/ManagerialReportPrintModal';
import { OnboardingTour, hasCompletedTour } from './components/OnboardingTour';
import { TechnicalProposalPrintModal } from './components/TechnicalProposalPrintModal';
import { Sidebar } from './components/Sidebar';
import { downloadFile } from './utils/formatters';
import { canUserAccessTab, canUserCreateWorkOrder, getRoleInfo } from './utils/permissions';
import {
  LayoutDashboard,
  Wrench,
  Camera,
  Clock,
  FileSpreadsheet,
  FileText,
  Users,
  DollarSign,
  Tag,
  Settings,
  Plus,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  Menu,
  X,
  Sun,
  Moon,
  Building2,
  Sparkles,
  Database,
  CreditCard,
  Search,
  MessageSquare,
  Bell,
  LogOut,
  ChevronDown,
  User,
} from 'lucide-react';

type NavEntry = { tab: string; title?: string };

export default function App() {
  /** Navegação profunda (pilha Fiori): Home → módulo → (form/modal) */
  const [navStack, setNavStack] = useState<NavEntry[]>(() => {
    try {
      const h = (window.location.hash || '').replace(/^#\/?/, '');
      const tab = (h.split('/')[0] || 'dashboard').trim() || 'dashboard';
      if (tab && tab !== 'dashboard') return [{ tab: 'dashboard' }, { tab }];
    } catch { /* ignore */ }
    return [{ tab: 'dashboard' }];
  });
  const activeTab = navStack[navStack.length - 1]?.tab || 'dashboard';
  const canGoBack = navStack.length > 1;

  const navigateTo = React.useCallback((tab: string, opts?: { replace?: boolean; title?: string }) => {
    const entry: NavEntry = { tab, title: opts?.title };
    setNavStack((prev) => {
      if (opts?.replace) {
        if (tab === 'dashboard') return [{ tab: 'dashboard' }];
        return [{ tab: 'dashboard' }, entry];
      }
      const top = prev[prev.length - 1];
      if (top?.tab === tab) return prev;
      // a partir do menu (home): empilha sobre dashboard
      if (prev.length === 1 && prev[0].tab === 'dashboard') {
        return [{ tab: 'dashboard' }, entry];
      }
      // troca de módulo irmão: substitui o topo mantendo a home na base
      if (prev.length >= 2 && prev[0].tab === 'dashboard') {
        return [{ tab: 'dashboard' }, entry];
      }
      return [...prev, entry];
    });
    try {
      window.location.hash = tab === 'dashboard' ? '#/dashboard' : `#/${tab}`;
    } catch { /* ignore */ }
  }, []);

  const navigateBack = React.useCallback(() => {
    setNavStack((prev) => {
      if (prev.length <= 1) return [{ tab: 'dashboard' }];
      const next = prev.slice(0, -1);
      const top = next[next.length - 1]?.tab || 'dashboard';
      try {
        window.location.hash = top === 'dashboard' ? '#/dashboard' : `#/${top}`;
      } catch { /* ignore */ }
      return next.length ? next : [{ tab: 'dashboard' }];
    });
  }, []);

  // Compat: vários pontos ainda chamam setActiveTab
  const setActiveTab = React.useCallback(
    (tab: string | ((prev: string) => string)) => {
      const next = typeof tab === 'function' ? tab(activeTab) : tab;
      navigateTo(next, { replace: true });
    },
    [activeTab, navigateTo],
  );
  const [dbVersion, setDbVersion] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authBootstrapping, setAuthBootstrapping] = useState<boolean>(true);
  const [authScreen, setAuthScreen] = useState<'login' | 'signup' | 'platform'>('login');
  const [platformUser, setPlatformUser] = useState<{ id: string; name: string; email: string; role: string } | null>(null);



  // Database state
  const [company, setCompany] = useState<CompanyProfile>(storage.getCompany());
  const [companies, setCompanies] = useState<Company[]>(storage.getCompanies());
  const [activeCompanyId, setActiveCompanyId] = useState<string>(storage.getActiveCompanyId());
  const [users, setUsers] = useState<SystemUser[]>(storage.getUsers());
  const [currentUser, setCurrentUser] = useState<SystemUser>(storage.getCurrentUser());
  const [clients, setClients] = useState<Client[]>(storage.getClients());
  const [services, setServices] = useState<ServiceItem[]>(storage.getServices());
  const [contracts, setContracts] = useState<Contract[]>(storage.getContracts());
  const [equipmentTags, setEquipmentTags] = useState<EquipmentTag[]>(storage.getEquipmentTags());
  const [launchAssets, setLaunchAssets] = useState(storage.getLaunchAssets());
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(storage.getTeamMembers());
  const [quotes, setQuotes] = useState<Quote[]>(storage.getQuotes());
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(storage.getWorkOrders());
  const [transactions, setTransactions] = useState<Transaction[]>(storage.getTransactions());
  const [dailyReports, setDailyReports] = useState<DailyReport[]>(storage.getDailyReports());
  const [timeSheets, setTimeSheets] = useState<TimeSheetReport[]>(storage.getTimeSheets());
  const [measurementBulletins, setMeasurementBulletins] = useState<MeasurementBulletin[]>(storage.getMeasurementBulletins());

  // Modals state
  const [isWorkOrderModalOpen, setIsWorkOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<WorkOrder | null>(null);

  const [isDailyReportModalOpen, setIsDailyReportModalOpen] = useState(false);
  const [editingDailyReport, setEditingDailyReport] = useState<DailyReport | null>(null);

  const [isTimeSheetModalOpen, setIsTimeSheetModalOpen] = useState(false);
  const [editingTimeSheet, setEditingTimeSheet] = useState<TimeSheetReport | null>(null);

  const [isMeasurementBulletinModalOpen, setIsMeasurementBulletinModalOpen] = useState(false);
  const [editingMeasurementBulletin, setEditingMeasurementBulletin] = useState<MeasurementBulletin | null>(null);
  const [bmPrefillWorkOrderId, setBmPrefillWorkOrderId] = useState<string | undefined>(undefined);

  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);

  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);

  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<SystemUser | null>(null);

  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState<EquipmentTag | null>(null);
  const [isEquipmentModalOpen, setIsEquipmentModalOpen] = useState(false);
  const [editingLaunchAsset, setEditingLaunchAsset] = useState<any>(null);
  const [isLaunchAssetModalOpen, setIsLaunchAssetModalOpen] = useState(false);
  const [defaultAssetTagId, setDefaultAssetTagId] = useState<string | undefined>(undefined);
  const [editingTeamMember, setEditingTeamMember] = useState<TeamMember | null>(null);
  const [isTeamMemberModalOpen, setIsTeamMemberModalOpen] = useState(false);

  // Print Modals state
  const [printingOrder, setPrintingOrder] = useState<WorkOrder | null>(null);
  const [printingDailyPhotoReport, setPrintingDailyPhotoReport] = useState<any>(null);
  const [printingDailyReport, setPrintingDailyReport] = useState<DailyReport | null>(null);
  const [printingTimeSheet, setPrintingTimeSheet] = useState<TimeSheetReport | null>(null);
  const [printingMeasurementBulletin, setPrintingMeasurementBulletin] = useState<MeasurementBulletin | null>(null);
  const [printingTechQuote, setPrintingTechQuote] = useState<any>(null);
  const [showTour, setShowTour] = useState(false);
  const [printingManagerial, setPrintingManagerial] = useState<{ rows: ManagerialRow[]; filters: ManagerialFilters } | null>(null);
  const [printingQuote, setPrintingQuote] = useState<Quote | null>(null);

  // Collapsible Sidebar state with persistent user preference
  // Menu lateral: sempre inicia recolhido; abre só pelo botão do canto superior
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [shellSearch, setShellSearch] = useState('');
  const [shellUserMenuOpen, setShellUserMenuOpen] = useState(false);

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('autogestao_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Tema SAP (Horizon / Horizon Dark / Fiori 3) — configurado em Ajustes
  const [themeId, setThemeId] = useState<AppThemeId>(() => readStoredTheme());
  const theme = themeId === 'horizon_dark' ? 'dark' : 'light';

  useEffect(() => {
    applyAppTheme(themeId);
  }, [themeId]);


  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleThemeChange = (id: AppThemeId) => {
    setThemeId(id);
    applyAppTheme(id);
    showToast(
      id === 'horizon_dark'
        ? 'Tema Evening Horizon (escuro) aplicado.'
        : id === 'fiori_3'
          ? 'Tema SAP Fiori 3 aplicado.'
          : 'Tema Morning Horizon (claro) aplicado.',
    );
  };

  const reloadData = () => {
    // Mantém autenticado se houver token (evita "logout" em refresh de dados)
    if (storage.hasToken()) setIsAuthenticated(true);
    else setIsAuthenticated(false);
    setCompany(storage.getCompany());
    setCompanies(storage.getCompanies());
    setActiveCompanyId(storage.getActiveCompanyId());
    setUsers(storage.getUsers());
    setCurrentUser(storage.getCurrentUser());
    setClients(storage.getClients());
    setServices(storage.getServices());
    setContracts(storage.getContracts());
    setEquipmentTags(storage.getEquipmentTags());
    setLaunchAssets(storage.getLaunchAssets());
    setTeamMembers(storage.getTeamMembers());
    setQuotes(storage.getQuotes());
    setWorkOrders(storage.getWorkOrders());
    setTransactions(storage.getTransactions());
    setDailyReports(storage.getDailyReports());
    setTimeSheets(storage.getTimeSheets());
    setMeasurementBulletins(storage.getMeasurementBulletins());
    setDbVersion((v) => v + 1);
  };

  useEffect(() => {
    storage.clearBrowserStorage();

    (async () => {
      try {
        if (storage.hasToken()) {
          const ok = await storage.restoreSession();
          if (ok) {
            reloadData();
            setIsAuthenticated(true);
          }
        }
      } catch {
        /* API offline ou token inválido */
      } finally {
        setAuthBootstrapping(false);
      }
    })();

    const unsubscribe = storage.subscribe(() => {
      reloadData();
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (getPlatformToken()) {
          const me = await platformApi.me();
          if (me?.user) {
            setPlatformUser(me.user);
          }
        }
      } catch {
        setPlatformToken(null);
      }
    })();
  }, []);
  useEffect(() => {
    const goPlatform = () => setAuthScreen('platform');
    window.addEventListener('autogestao:platform-login', goPlatform);
    return () => window.removeEventListener('autogestao:platform-login', goPlatform);
  }, []);




  // Handlers for Work Orders
  const handleSaveWorkOrder = async (order: WorkOrder) => {
    try {
      await storage.saveWorkOrder(order);
      if (order.quoteId) {
        const q = storage.getQuotes().find((x) => x.id === order.quoteId);
        if (q && q.convertedWorkOrderId !== order.id) {
          await storage.saveQuote({
            ...q,
            convertedWorkOrderId: order.id,
            status: q.status === 'draft' ? 'approved' : q.status,
          });
        }
      }
      await storage.reloadFromServer();
      reloadData();
      setIsWorkOrderModalOpen(false);
      setEditingOrder(null);
      showToast(`OS ${order.number || order.id} gravada no banco.`);
    } catch (e: any) {
      showToast(`Erro ao gravar OS: ${e?.message || e}`);
    }
  };

  const handleDeleteWorkOrder = (id: string) => {
    storage.deleteWorkOrder(id);
    showToast(`OS ${id} excluída.`);
  };

  const handleUpdateOrderStatus = (order: WorkOrder, newStatus: OSStatus) => {
    let completionDate = order.completionDate;
    if (newStatus === 'completed') {
      const today = new Date().toISOString().split('T')[0];
      const suggested = order.completionDate || today;
      const informed = window.prompt(
        'Informe a Data de Conclusão Efetiva (AAAA-MM-DD):',
        suggested,
      );
      if (informed === null) {
        showToast('Alteração de status cancelada.');
        return;
      }
      const trimmed = informed.trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        alert('Data inválida. Use o formato AAAA-MM-DD.');
        return;
      }
      completionDate = trimmed;
    }
    const updated = {
      ...order,
      status: newStatus,
      completionDate: newStatus === 'completed' ? completionDate : order.completionDate,
    };
    storage.saveWorkOrder(updated);
    showToast(`Status da OS ${order.number || order.id} alterado.`);
  };

  // Handlers for Daily Reports (RDO)
  const handleSaveDailyReport = async (rdo: DailyReport) => {
    try {
      await storage.saveDailyReport(rdo);
      await storage.reloadFromServer();
      reloadData();
      setIsDailyReportModalOpen(false);
      setEditingDailyReport(null);
      showToast(`RDO ${rdo.id} gravado no banco.`);
    } catch (e: any) {
      showToast(`Erro ao gravar RDO: ${e?.message || e}`);
    }
  };

  const handleDeleteDailyReport = (id: string) => {
    storage.deleteDailyReport(id);
    showToast(`RDO ${id} excluído.`);
  };

  // Handlers for TimeSheets (DHT)
  const handleSaveTimeSheet = async (dht: TimeSheetReport) => {
    try {
      await storage.saveTimeSheet(dht);
      await storage.reloadFromServer();
      reloadData();
      setIsTimeSheetModalOpen(false);
      setEditingTimeSheet(null);
      showToast(`DHT ${dht.id} gravado no banco.`);
    } catch (e: any) {
      showToast(`Erro ao gravar DHT: ${e?.message || e}`);
    }
  };

  const handleDeleteTimeSheet = (id: string) => {
    storage.deleteTimeSheet(id);
    showToast(`Demonstrativo ${id} excluído.`);
  };

  // Handlers for Measurement Bulletins (BM)
  const handleFaturarWorkOrder = (order: WorkOrder) => {
    setEditingMeasurementBulletin(null);
    setBmPrefillWorkOrderId(order.id);
    setIsMeasurementBulletinModalOpen(true);
    showToast(`BM a partir da OS ${order.number || order.id}`);
  };

  const handleSaveMeasurementBulletin = async (bm: MeasurementBulletin) => {
    try {
      const prev = storage.getMeasurementBulletins().find((x) => x.id === bm.id);
      const becameInvoiced =
        bm.status === 'invoiced' && prev?.status !== 'invoiced';

      await storage.saveMeasurementBulletin(bm);

      // OS: marcar pagamento parcial/faturado
      if (bm.workOrderId) {
        const os = storage.getWorkOrders().find((w) => w.id === bm.workOrderId);
        if (os) {
          const nextPay =
            bm.status === 'invoiced'
              ? os.paymentStatus === 'paid'
                ? 'paid'
                : 'partial'
              : os.paymentStatus === 'unpaid'
                ? 'partial'
                : os.paymentStatus;
          if (nextPay && nextPay !== os.paymentStatus) {
            await storage.saveWorkOrder({ ...os, paymentStatus: nextPay });
          }
        }
      }

      // Ao faturar (NF emitida): gerar lançamento financeiro (receita) com valor líquido do BM
      let financeMsg = '';
      if (bm.status === 'invoiced') {
        const amount = Number(bm.netAmountToInvoice) || 0;
        const txs = storage.getTransactions() || [];
        const already = txs.find(
          (tx) =>
            (tx as any).relatedMeasurementBulletinId === bm.id ||
            (tx.relatedWorkOrderId === bm.workOrderId &&
              (tx.description || '').includes(bm.id) &&
              tx.type === 'income'),
        );
        if (amount > 0 && !already) {
          const os = storage.getWorkOrders().find((w) => w.id === bm.workOrderId);
          const txId = `tx_bm_${bm.id}`;
          await storage.saveTransaction({
            id: txId,
            type: 'income',
            description: `NF / Faturamento BM ${bm.id}${bm.title ? ` — ${bm.title}` : ''}${
              os?.number || os?.id ? ` (OS ${os.number || os.id})` : ''
            }`,
            amount,
            category: 'servico_os',
            date: new Date().toISOString().slice(0, 10),
            status: 'pending',
            paymentMethod: 'Boleto',
            relatedWorkOrderId: bm.workOrderId || undefined,
            clientId: bm.clientId || os?.clientId,
            clientName: bm.clientName || os?.clientName || '',
            relatedMeasurementBulletinId: bm.id,
            notes: `Gerado automaticamente ao marcar BM como Faturado / NF Emitida. Líquido: ${amount}`,
            createdAt: new Date().toISOString(),
          } as any);
          financeMsg = ' Lançamento financeiro gerado.';
        } else if (already) {
          financeMsg = ' Lançamento financeiro já existia.';
        } else if (becameInvoiced && amount <= 0) {
          financeMsg = ' BM faturado sem valor líquido — lançamento não gerado.';
        }
      }

      await storage.reloadFromServer();
      reloadData();
      setIsMeasurementBulletinModalOpen(false);
      setEditingMeasurementBulletin(null);
      setBmPrefillWorkOrderId(undefined);
      showToast(`BM ${bm.id} gravado no banco.${financeMsg}`);
    } catch (e: any) {
      showToast(`Erro ao gravar BM: ${e?.message || e}`);
    }
  };

  const handleDeleteMeasurementBulletin = (id: string) => {
    storage.deleteMeasurementBulletin(id);
    showToast(`Boletim ${id} excluído.`);
  };

  // Handlers for Quotes
  const handleSaveQuote = async (quote: Quote) => {
    try {
      const sessionBefore = storage.getCurrentUser();
      await storage.saveQuote(quote);
      // Atualiza listas sem derrubar a sessão
      try {
        await storage.reloadFromServer();
      } catch {
        /* mantém dados em memória se refresh falhar */
      }
      // Garante que o usuário logado não mudou
      const sessionAfter = storage.getCurrentUser();
      if (sessionBefore?.id && sessionAfter?.id && sessionBefore.id !== sessionAfter.id) {
        // restaura sessão anterior na memória
        (storage as any).restoreCurrentUser?.(sessionBefore);
      }
      reloadData();
      setCurrentUser(storage.getCurrentUser());
      setIsAuthenticated(true);
      setIsQuoteModalOpen(false);
      setEditingQuote(null);
      showToast(`Orçamento ${quote.number || quote.id} gravado no banco.`);
    } catch (e: any) {
      showToast(`Erro ao gravar orçamento: ${e?.message || e}`);
    }
  };

  const handleDeleteQuote = (id: string) => {
    storage.deleteQuote(id);
    showToast(`Orçamento ${id} excluído.`);
  };

  const handleUpdateQuoteStatus = (quote: Quote, status: QuoteStatus) => {
    const updated = { ...quote, status };
    storage.saveQuote(updated);
    showToast(`Status da proposta ${quote.id} atualizado.`);
  };

  const handleConvertQuoteToWorkOrder = (quoteId: string) => {
    const tech = storage.getCurrentUser()?.name || '';
    const os = storage.convertQuoteToWorkOrder(quoteId, tech);
    if (os) {
      setWorkOrders(storage.getWorkOrders());
      setQuotes(storage.getQuotes());
      showToast(`Orçamento convertido na OS ${os.number || os.id}. Solicitante e itens copiados.`);
      setEditingOrder(os);
      setIsWorkOrderModalOpen(true);
    } else {
      showToast('Não foi possível gerar a OS a partir deste orçamento.');
    }
  };

  const handleOpenWorkOrderFromQuote = (workOrderId: string) => {
    const os = storage.getWorkOrders().find((w) => w.id === workOrderId || w.number === workOrderId);
    if (os) {
      setEditingOrder(os);
      setIsWorkOrderModalOpen(true);
    } else {
      showToast('Ordem de Serviço não encontrada.');
    }
  };

  // Handlers for Clients
  const handleSaveClient = async (client: Client) => {
    try {
      await storage.saveClient(client);
      await storage.reloadFromServer();
      reloadData();
      setIsClientModalOpen(false);
      setEditingClient(null);
      showToast(`Cliente ${client.name} gravado no banco.`);
    } catch (e: any) {
      showToast(`Erro ao gravar cliente: ${e?.message || e}`);
    }
  };

  const handleDeleteClient = (id: string) => {
    storage.deleteClient(id);
    showToast('Cliente excluído.');
  };

  const handleNewWorkOrderForClient = (client: Client) => {
    setEditingOrder(null);
    setIsWorkOrderModalOpen(true);
  };

  // Handlers for Transactions
  const handleSaveTransaction = async (tx: Transaction) => {
    try {
      await storage.saveTransaction(tx);
      await storage.reloadFromServer();
      reloadData();
      setIsTransactionModalOpen(false);
      setEditingTransaction(null);
      showToast('Lançamento financeiro gravado no banco.');
    } catch (e: any) {
      showToast(`Erro ao gravar lançamento: ${e?.message || e}`);
    }
  };

  const handleDeleteTransaction = (id: string) => {
    storage.deleteTransaction(id);
    showToast('Lançamento excluído.');
  };

  const handleToggleTransactionStatus = (tx: Transaction) => {
    const newStatus = tx.status === 'paid' ? 'pending' : 'paid';
    storage.saveTransaction({ ...tx, status: newStatus });
    showToast(`Lançamento marcado como ${newStatus === 'paid' ? 'pago' : 'pendente'}.`);
  };

  // Handlers for Services



  const handleSaveTeamMember = async (m: TeamMember) => {
    try {
      await storage.saveTeamMember(m);
      await storage.reloadFromServer();
      reloadData();
      setIsTeamMemberModalOpen(false);
      setEditingTeamMember(null);
      showToast(`Membro ${m.name} gravado no banco.`);
    } catch (e: any) {
      showToast(`Erro ao gravar membro: ${e?.message || e}`);
    }
  };

  const handleDeleteTeamMember = (id: string) => {
    storage.deleteTeamMember(id);
    setTeamMembers(storage.getTeamMembers());
    showToast('Membro da equipe excluído.');
  };

  const handleSaveEquipmentTag = async (item: EquipmentTag) => {
    try {
      await storage.saveEquipmentTag(item);
      await storage.reloadFromServer();
      reloadData();
      setIsEquipmentModalOpen(false);
      setEditingEquipment(null);
      showToast(`TAG ${(item as any).tag || item.code || item.id} gravada no banco.`);
    } catch (e: any) {
      showToast(`Erro ao gravar TAG: ${e?.message || e}`);
    }
  };

  const handleDeleteEquipmentTag = (id: string) => {
    storage.deleteEquipmentTag(id);
    setEquipmentTags(storage.getEquipmentTags());
    setLaunchAssets(storage.getLaunchAssets());
    setLaunchAssets(storage.getLaunchAssets());
    setToastMessage('Equipamento/TAG excluído.');
  };

  const handleSaveLaunchAsset = (item: any) => {
    storage.saveLaunchAsset(item);
    setLaunchAssets(storage.getLaunchAssets());
    setIsLaunchAssetModalOpen(false);
    setEditingLaunchAsset(null);
    setDefaultAssetTagId(undefined);
    showToast('Lançamento salvo.');
  };

  const handleDeleteLaunchAsset = (id: string) => {
    storage.deleteLaunchAsset(id);
    setLaunchAssets(storage.getLaunchAssets());
    showToast('Lançamento excluído.');
  };


  const handleSaveContract = async (contract: Contract) => {
    // grava no banco via storage
    try {
      await storage.saveContract(contract);
    } catch (e) {
      console.error(e);
      setToastMessage('Erro ao salvar contrato.');
      return;
    }
    setContracts(storage.getContracts());
    setEquipmentTags(storage.getEquipmentTags());
    setLaunchAssets(storage.getLaunchAssets());
    setIsContractModalOpen(false);
    setEditingContract(null);
    setToastMessage('Contrato, turno e tabela de preços salvos.');
  };

  const handleDeleteContract = (id: string) => {
    storage.deleteContract(id);
    setContracts(storage.getContracts());
    setEquipmentTags(storage.getEquipmentTags());
    setLaunchAssets(storage.getLaunchAssets());
    setToastMessage('Contrato excluído.');
  };

  const handleSaveService = async (service: ServiceItem) => {
    try {
      await storage.saveService(service);
      await storage.reloadFromServer();
      reloadData();
      setIsServiceModalOpen(false);
      setEditingService(null);
      showToast('Serviço gravado no banco.');
    } catch (e: any) {
      showToast(`Erro ao gravar serviço: ${e?.message || e}`);
    }
  };

  const handleDeleteService = (id: string) => {
    storage.deleteService(id);
    showToast('Serviço removido do catálogo.');
  };

  // Handlers for Companies
  const handleSaveCompany = async (comp: Company) => {
    try {
      await storage.saveCompany(comp);
      await storage.reloadFromServer();
      reloadData();
      setIsCompanyModalOpen(false);
      setEditingCompany(null);
      showToast(`Empresa "${comp.name}" gravada no banco.`);
    } catch (e: any) {
      showToast(`Erro ao gravar empresa: ${e?.message || e}`);
    }
  };

  const handleDeleteCompany = (id: string) => {
    const res = storage.deleteCompany(id);
    if (res.success) {
      showToast('Empresa / filial excluída.');
    } else {
      showToast(res.message || 'Não foi possível excluir a empresa.');
    }
  };

  const handleSetActiveCompany = (id: string) => {
    storage.setActiveCompany(id);
    const comp = storage.getActiveCompany();
    showToast(`Empresa ativa no workspace: "${comp.name}"!`);
  };

  // Handlers for Users
  const handleSaveUser = async (usr: SystemUser) => {
    try {
      await storage.saveUser(usr);
      await storage.reloadFromServer();
      reloadData();
      setIsUserModalOpen(false);
      setEditingUser(null);
      showToast(`Usuário "${usr.name}" gravado no banco.`);
    } catch (e: any) {
      showToast(`Erro ao gravar usuário: ${e?.message || e}`);
    }
  };

  const handleDeleteUser = (id: string) => {
    const res = storage.deleteUser(id);
    if (res.success) {
      showToast('Usuário excluído.');
    } else {
      showToast(res.message || 'Não foi possível excluir o usuário.');
    }
  };

  const handleLoginSuccess = (usr: SystemUser) => {
    setIsAuthenticated(true);
    setCurrentUser(usr);
    reloadData();
    showToast(`Bem-vindo(a), ${usr.name}!`);
  };

  const handleLogout = async () => {
    await storage.logout();
    setIsAuthenticated(false);
    showToast('Sessão encerrada com sucesso.');
  };

  const handleBackupDownload = async () => {
    try {
      const { json, counts } = await storage.exportBackupFromServer();
      const date = new Date().toISOString().split('T')[0];
      downloadFile(json, `backup-autogestao-${date}.json`, 'application/json');
      const summary = counts
        ? Object.entries(counts)
            .filter(([, n]) => Number(n) > 0)
            .map(([k, n]) => `${k}:${n}`)
            .slice(0, 6)
            .join(' · ')
        : '';
      showToast(summary ? `Backup baixado do servidor (${summary})` : 'Backup baixado do servidor.');
    } catch (e: any) {
      try {
        const json = storage.exportBackupJson();
        const date = new Date().toISOString().split('T')[0];
        downloadFile(json, `backup-autogestao-${date}.json`, 'application/json');
        showToast('Backup baixado (cópia em memória — API indisponível).');
      } catch {
        showToast(`Falha ao baixar backup: ${e?.message || e}`);
      }
    }
  };

  const handleBackupRestore = async (jsonContent: string) => {
    try {
      const result = await storage.restoreBackup(jsonContent);
      if (!result.success) {
        showToast(`Falha ao restaurar: ${(result as any).message || 'erro desconhecido'}`);
        return;
      }
      await storage.reloadFromServer();
      reloadData();
      const imported = (result as any).imported;
      const detail =
        imported && typeof imported === 'object'
          ? Object.entries(imported)
              .filter(([, n]) => Number(n) > 0)
              .map(([k, n]) => `${k}:${n}`)
              .slice(0, 8)
              .join(' · ')
          : '';
      showToast(detail ? `Backup restaurado (${detail}).` : 'Backup restaurado com sucesso.');
    } catch (e: any) {
      showToast(`Falha ao restaurar: ${e?.message || e}`);
    }
  };


    // Deep link: #/quotes, #/workOrders, etc.
  useEffect(() => {
    const applyHash = () => {
      try {
        const h = (window.location.hash || '').replace(/^#\/?/, '');
        const tab = (h.split('/')[0] || '').trim();
        if (!tab) return;
        setNavStack((prev) => {
          const top = prev[prev.length - 1]?.tab;
          if (top === tab) return prev;
          if (tab === 'dashboard') return [{ tab: 'dashboard' }];
          return [{ tab: 'dashboard' }, { tab }];
        });
      } catch { /* ignore */ }
    };
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, []);

useEffect(() => {
    // billing é liberado para admin/manager/owner fora do mapa de permissões legado
    if (activeTab === 'billing') {
      const role = (currentUser?.role || '').toLowerCase();
      const allowed = role === 'admin' || role === 'manager' || !!(currentUser as any)?.isOwner;
      if (!allowed) navigateTo('dashboard', { replace: true });
      return;
    }
    if (!canUserAccessTab(currentUser, activeTab)) {
      navigateTo('dashboard', { replace: true });
    }
  }, [currentUser, activeTab]);

  const canCreateOS = canUserCreateWorkOrder(currentUser);
  const roleInfo = getRoleInfo(currentUser.role);
  const isRequester = currentUser.role === 'requester';
  const isTabPermitted = canUserAccessTab(currentUser, activeTab);

  // Tour de primeiro acesso (apenas se ainda não concluído neste navegador)
  React.useEffect(() => {
    if (!currentUser?.id) {
      setShowTour(false);
      return;
    }
    if (hasCompletedTour(currentUser.id, currentUser as any)) {
      setShowTour(false);
      return;
    }
    setShowTour(true);
  }, [currentUser?.id]);


  // Scoped data based on active user role
  const scopedWorkOrders = isRequester
    ? workOrders.filter(
        (w) =>
          w.clientId === currentUser.clientId ||
          (currentUser.clientIds && currentUser.clientIds.includes(w.clientId)) ||
          w.requesterId === currentUser.clientRequesterId
      )
    : workOrders;

  const scopedDailyReports = isRequester
    ? dailyReports.filter(
        (r) =>
          r.clientId === currentUser.clientId ||
          (currentUser.clientIds && currentUser.clientIds.includes(r.clientId)) ||
          r.requesterId === currentUser.clientRequesterId
      )
    : dailyReports;

  const scopedTimeSheets = isRequester
    ? timeSheets.filter(
        (t) =>
          t.clientId === currentUser.clientId ||
          (currentUser.clientIds && currentUser.clientIds.includes(t.clientId)) ||
          t.requesterId === currentUser.clientRequesterId
      )
    : timeSheets;

  const scopedMeasurementBulletins = isRequester
    ? measurementBulletins.filter(
        (b) =>
          b.clientId === currentUser.clientId ||
          (currentUser.clientIds && currentUser.clientIds.includes(b.clientId)) ||
          b.requesterId === currentUser.clientRequesterId
      )
    : measurementBulletins;

  const scopedQuotes = isRequester
    ? quotes.filter(
        (q) =>
          q.clientId === currentUser.clientId ||
          (currentUser.clientIds && currentUser.clientIds.includes(q.clientId))
      )
    : quotes;

  const scopedClients = isRequester
    ? clients.filter(
        (c) =>
          c.id === currentUser.clientId ||
          (currentUser.clientIds && currentUser.clientIds.includes(c.id))
      )
    : clients;

  const TAB_METADATA: Record<string, { label: string; icon: any; category: string }> = {
    dashboard: { label: 'Painel Geral', icon: LayoutDashboard, category: 'Visão Geral' },
    workOrders: { label: 'Ordens de Serviço (OS)', icon: Wrench, category: 'Operacional Técnico' },
    dailyReports: { label: 'Diário de Obra (RDO)', icon: Camera, category: 'Operacional Técnico' },
    timeSheets: { label: 'Horas Trabalhadas (DHT)', icon: Clock, category: 'Operacional Técnico' },
    measurementBulletins: { label: 'Boletim de Medição (BM)', icon: FileSpreadsheet, category: 'Operacional Técnico' },
    quotes: { label: 'Orçamentos & Propostas', icon: FileText, category: 'Comercial' },
    clients: { label: 'Clientes (CRM)', icon: Building2, category: 'Comercial' },
    managerialReport: { label: 'Relatório Gerencial', icon: FileText, category: 'Comercial' },
    financial: { label: 'Financeiro & Fluxo', icon: DollarSign, category: 'Financeiro' },
    services: { label: 'Catálogo de Serviços', icon: Tag, category: 'Comercial' },
    contracts: { label: 'Contratos e Preços', icon: Tag, category: 'Comercial' },
    equipmentTags: { label: 'TAGs do cliente', icon: Tag, category: 'Comercial' },
    teamMembers: { label: 'Funcionários / Equipe', icon: Users, category: 'Operacional' },
    companies: { label: 'Empresas & Filiais', icon: Building2, category: 'Configuração' },
    users: { label: 'Usuários do Sistema', icon: Users, category: 'Configuração' },
    settings: { label: 'Ajustes & Backup', icon: Settings, category: 'Configuração' },
    billing: { label: 'Assinatura & Planos', icon: CreditCard, category: 'Configuração' },
  };

  const currentTabInfo = TAB_METADATA[activeTab] || {
    label: 'Painel Geral',
    icon: LayoutDashboard,
    category: 'Visão Geral',
  };
  const TabIcon = currentTabInfo.icon;

  if (authBootstrapping) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0c10] text-neutral-100 font-sans">
        <div className="text-center space-y-3">
          <div className="mx-auto h-10 w-10 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
          <p className="text-sm text-neutral-400">Carregando AutoGestão…</p>
        </div>
      </div>
    );
  }

  // Super-admin da plataforma
  if (platformUser) {
    return (
      <PlatformAdminView
        user={platformUser}
        onLogout={() => {
          platformApi.logout();
          setPlatformUser(null);
          setAuthScreen('login');
        }}
      />
    );
  }

  if (!isAuthenticated) {
    return (
      <div className={`min-h-screen font-sans ${theme === 'light' ? 'bg-[#f5f6f7] text-[#1d2d3e]' : 'bg-[#12171c] text-neutral-100'}`}>
        {authScreen === 'platform' ? (
          <PlatformLoginView
            onSuccess={(usr) => {
              setPlatformUser(usr);
            }}
            onBack={() => setAuthScreen('login')}
          />
        ) : authScreen === 'signup' ? (
          <SignupView
            onSignupSuccess={(usr) => {
              handleLoginSuccess(usr as SystemUser);
              setAuthScreen('login');
            }}
            onBackToLogin={() => setAuthScreen('login')}
          />
        ) : (
          <LoginView
            company={company || storage.getCompany()}
            users={users && users.length > 0 ? users : storage.getUsers()}
            onLoginSuccess={handleLoginSuccess}
            onGoToSignup={() => setAuthScreen('signup')}
          />
        )}

        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-neutral-900 border border-neutral-700 p-3 shadow-2xl text-xs text-neutral-100 animate-in fade-in slide-in-from-bottom-2">
            <CheckCircle2 className="h-4 w-4 text-amber-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}
      </div>
    );
  }


  const logoSrc = (company as any)?.logoUrl || '';

  return (
    <div className={`h-screen max-h-screen overflow-hidden flex flex-col font-sans transition-colors duration-200 ${theme === 'light' ? 'bg-[#f5f6f7] text-[#32363a]' : 'bg-[#12171c] text-neutral-100'}`}>
      <SubscriptionBanner onGoToBilling={() => setActiveTab('billing')} />
      <div className="flex flex-1 flex-col min-h-0 overflow-hidden">
      {/* Lateral Sidebar (desktop collapsible + mobile drawer) */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tabId) => { navigateTo(tabId); setIsMobileSidebarOpen(false); }}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
        company={company}
        companies={companies}
        currentUser={currentUser}
        onSelectCompany={handleSetActiveCompany}
        onLogout={handleLogout}
        counts={{
          workOrders: scopedWorkOrders.filter((w) => w.status === 'in_progress').length,
          dailyReports: scopedDailyReports.length,
          timeSheets: scopedTimeSheets.length,
          measurementBulletins: scopedMeasurementBulletins.length,
          quotes: scopedQuotes.filter((q) => q.status === 'sent' || q.status === 'draft').length,
          clients: scopedClients.length,
          users: users.length,
          companies: companies.length,
        }}
        onNewWorkOrder={() => {
          setEditingOrder(null);
          setIsWorkOrderModalOpen(true);
        }}
        onBackupDownload={handleBackupDownload}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        {/* SAP Fiori Shell Bar */}
        <header
          className="sap-shell-bar no-print sticky top-0 z-50 flex items-center justify-between gap-2 px-2 sm:px-4 h-12 text-white shrink-0 shadow-md"
          style={{ background: '#354a5f' }}
        >
          {/* Left: logo + menu/voltar + título */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 rounded-lg bg-white items-center justify-center shrink-0 overflow-hidden border border-white/30 shadow-sm">
              {logoSrc ? (
                <img src={logoSrc} alt={company.name} className="h-full w-full object-contain p-1" />
              ) : (
                <span className="text-xs font-black text-[#354a5f]">AG</span>
              )}
            </div>
            {!(activeTab === 'dashboard' && !canGoBack) && (
              <button
                type="button"
                onClick={() => {
                  // Volta um nível: fecha modal aberto ou retorna na pilha
                  if (isQuoteModalOpen || isWorkOrderModalOpen || isClientModalOpen ||
                      isContractModalOpen || isServiceModalOpen || isDailyReportModalOpen ||
                      isTimeSheetModalOpen || isMeasurementBulletinModalOpen || isCompanyModalOpen ||
                      isUserModalOpen || isTransactionModalOpen || isEquipmentModalOpen ||
                      isTeamMemberModalOpen || isLaunchAssetModalOpen) {
                    setIsQuoteModalOpen(false); setEditingQuote(null);
                    setIsWorkOrderModalOpen(false); setEditingOrder(null);
                    setIsClientModalOpen(false); setEditingClient(null);
                    setIsContractModalOpen(false); setEditingContract(null);
                    setIsServiceModalOpen(false); setEditingService(null);
                    setIsDailyReportModalOpen(false); setEditingDailyReport(null);
                    setIsTimeSheetModalOpen(false); setEditingTimeSheet(null);
                    setIsMeasurementBulletinModalOpen(false); setEditingMeasurementBulletin(null);
                    setIsCompanyModalOpen(false); setEditingCompany(null);
                    setIsUserModalOpen(false); setEditingUser(null);
                    setIsTransactionModalOpen(false); setEditingTransaction(null);
                    setIsEquipmentModalOpen(false); setEditingEquipment(null);
                    setIsTeamMemberModalOpen(false); setEditingTeamMember(null);
                    setIsLaunchAssetModalOpen(false); setEditingLaunchAsset(null);
                    return;
                  }
                  navigateBack();
                }}
                className="shell-back-btn inline-flex items-center justify-center h-10 w-10 rounded-lg shrink-0 shadow-sm transition-colors cursor-pointer"
                title="Voltar"
                aria-label="Voltar"
              >
                <span className="shell-back-icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path
                      d="M15 18l-6-6 6-6"
                      stroke="currentColor"
                      strokeWidth="2.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M20 12H9"
                      stroke="currentColor"
                      strokeWidth="2.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </button>
            )}

            <div className="flex items-center gap-2 min-w-0">
              <div className="hidden sm:flex w-8 h-8 rounded-lg bg-white/10 border border-white/15 text-white items-center justify-center shrink-0">
                <TabIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-[15px] font-semibold text-white truncate tracking-tight leading-tight">
                  {currentTabInfo.label}
                </h1>
                <p className="text-[10px] text-white/70 truncate leading-tight">
                  {navStack.length > 1 ? (
                    <span className="hidden sm:inline">
                      {navStack.map((e, i) => {
                        const meta = TAB_METADATA[e.tab] || { label: e.title || e.tab };
                        const isLast = i === navStack.length - 1;
                        return (
                          <span key={`${e.tab}-${i}`}>
                            {i > 0 && <span className="mx-1 opacity-60">/</span>}
                            {isLast ? (
                              <span className="text-white/90">{meta.label}</span>
                            ) : (
                              <button
                                type="button"
                                className="hover:underline text-white/70"
                                onClick={() => {
                                  const next = navStack.slice(0, i + 1);
                                  setNavStack(next);
                                  const top = next[next.length - 1]?.tab || 'dashboard';
                                  try { window.location.hash = top === 'dashboard' ? '#/dashboard' : `#/${top}`; } catch { /* */ }
                                }}
                              >
                                {meta.label}
                              </button>
                            )}
                          </span>
                        );
                      })}
                      <span className="mx-1 opacity-50">·</span>
                    </span>
                  ) : (
                    <span className="hidden sm:inline">{currentTabInfo.category} · </span>
                  )}
                  {company.name}
                </p>
              </div>
            </div>
          </div>

          {/* Center: busca global (estilo Fiori) */}
          <div className="hidden md:flex items-center flex-1 max-w-md mx-2">
            <div className="relative w-full">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/60 pointer-events-none" />
              <input
                type="search"
                value={shellSearch}
                onChange={(e) => setShellSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' || !shellSearch.trim()) return;
                  const q = shellSearch.trim().toLowerCase();
                  const hit = Object.entries(TAB_METADATA).find(
                    ([id, meta]) =>
                      id.toLowerCase().includes(q) ||
                      meta.label.toLowerCase().includes(q) ||
                      meta.category.toLowerCase().includes(q),
                  );
                  if (hit) {
                    navigateTo(hit[0]);
                    setShellSearch('');
                    showToast(`Abrindo ${hit[1].label}…`);
                  } else {
                    showToast(`Nenhum módulo para "${shellSearch.trim()}". Tente OS, RDO, Orçamento…`);
                  }
                }}
                placeholder="Buscar..."
                className="w-full h-8 rounded-full bg-white/10 border border-white/20 pl-8 pr-3 text-xs text-white placeholder:text-white/50 focus:outline-none focus:bg-white/15 focus:border-white/40"
              />
            </div>
          </div>

          {/* Right: SMS, notificações, usuário */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/10"
              title="Buscar"
              onClick={() => showToast('Abra a busca no desktop ou use os filtros da página.')}
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/10 relative"
              title="Mensagens / SMS"
              onClick={() => showToast('Central de mensagens / SMS em breve.')}
            >
              <MessageSquare className="w-4 h-4" />
            </button>
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/10 relative"
              title="Notificações"
              onClick={() => showToast('Nenhuma notificação nova.')}
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-amber-400" />
            </button>

            <div className="relative ml-0.5">
              <button
                type="button"
                onClick={() => setShellUserMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 h-9 pl-1 pr-1.5 sm:pr-2 rounded-full hover:bg-white/10 transition-colors"
                title={currentUser?.name || 'Usuário'}
              >
                <span className="h-7 w-7 rounded-full bg-[#0070f2] text-white text-[11px] font-bold flex items-center justify-center shrink-0 border border-white/30">
                  {(currentUser?.name || 'U')
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-white/80 hidden sm:block" />
              </button>
              {shellUserMenuOpen && (
                <>
                  <button
                    type="button"
                    className="fixed inset-0 z-40 cursor-default"
                    aria-label="Fechar menu do usuário"
                    onClick={() => setShellUserMenuOpen(false)}
                  />
                  <div
                    className="absolute right-0 top-full mt-1 z-[60] w-56 rounded-lg border border-[#d9dde1] bg-white shadow-2xl py-1"
                    style={{ color: '#1d2d3e', backgroundColor: '#ffffff' }}
                  >
                    <div className="px-3 py-2 border-b border-[#eaecee]" style={{ color: '#1d2d3e' }}>
                      <p className="text-xs font-semibold truncate" style={{ color: '#1d2d3e' }}>{currentUser?.name}</p>
                      <p className="text-[10px] truncate" style={{ color: '#6a6d70' }}>{currentUser?.email || roleInfo.label}</p>
                    </div>
                    <button
                      type="button"
                      className="w-full text-left px-3 py-2 text-xs flex items-center gap-2 hover:bg-[#f5f6f7]"
                      style={{ color: '#1d2d3e' }}
                      onClick={() => {
                        setShellUserMenuOpen(false);
                        setActiveTab('users');
                      }}
                    >
                      <User className="h-3.5 w-3.5" style={{ color: '#6a6d70' }} />
                      <span style={{ color: '#1d2d3e' }}>Perfil / Usuários</span>
                    </button>
                    <button
                      type="button"
                      className="w-full text-left px-3 py-2 text-xs flex items-center gap-2 hover:bg-[#f5f6f7]"
                      style={{ color: '#1d2d3e' }}
                      onClick={() => {
                        setShellUserMenuOpen(false);
                        setActiveTab('settings');
                      }}
                    >
                      <Settings className="h-3.5 w-3.5" style={{ color: '#6a6d70' }} />
                      <span style={{ color: '#1d2d3e' }}>Ajustes</span>
                    </button>
                    <button
                      type="button"
                      className="w-full text-left px-3 py-2 text-xs flex items-center gap-2 border-t border-[#eaecee] hover:bg-[#fef2f2]"
                      style={{ color: '#b91c1c' }}
                      onClick={() => {
                        setShellUserMenuOpen(false);
                        handleLogout();
                      }}
                    >
                      <LogOut className="h-3.5 w-3.5" style={{ color: '#b91c1c' }} />
                      <span style={{ color: '#b91c1c' }}>Sair</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* MAIN VIEW CONTENT AREA WITH ROUTE PROTECTION */}
        <main className={`flex-1 w-full max-w-none px-0 sm:px-0 pt-0 pb-0 overflow-y-auto min-h-0 ${theme === 'light' ? 'bg-[#f5f6f7]' : 'bg-[#12171c]'}`}>
          {!isTabPermitted && !showTour ? (
            <div className="rounded-2xl border border-red-500/30 bg-gradient-to-b from-red-950/20 via-neutral-900 to-neutral-900 p-8 text-center max-w-xl mx-auto my-12 shadow-xl animate-in fade-in duration-200">
              <div className="w-14 h-14 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center mx-auto text-red-400 mb-4 shadow-sm">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-neutral-100">Acesso Restrito ao Módulo</h2>
              <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
                O seu usuário atual (<strong className="text-neutral-200">{currentUser.name}</strong>) está autenticado como{' '}
                <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${roleInfo.badgeColor}`}>
                  {roleInfo.label}
                </span>{' '}
                e não possui autorização para acessar esta funcionalidade ({currentTabInfo.label}).
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  onClick={() => navigateTo('dashboard', { replace: true })}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 text-xs font-bold transition-colors cursor-pointer"
                >
                  Ir para o Painel Geral
                </button>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 rounded-xl border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Fazer Login com Outro Usuário
                </button>
              </div>
            </div>
          ) : (
            <>
              {(
                isQuoteModalOpen || isWorkOrderModalOpen || isClientModalOpen ||
                isContractModalOpen || isServiceModalOpen || isDailyReportModalOpen ||
                isTimeSheetModalOpen || isMeasurementBulletinModalOpen || isCompanyModalOpen ||
                isUserModalOpen || isTransactionModalOpen || isEquipmentModalOpen || isTeamMemberModalOpen ||
                isLaunchAssetModalOpen
              ) ? (
                <>
                  {isQuoteModalOpen && (
                    <QuoteModal
                      quote={editingQuote}
                      clients={clients}
                      services={services}
                      contracts={contracts}
                      equipmentTags={equipmentTags}
                      launchAssets={launchAssets}
                      companies={companies}
                      company={company}
                      onSaveEquipmentTag={handleSaveEquipmentTag}
                      onClose={() => { setIsQuoteModalOpen(false); setEditingQuote(null); }}
                      onSave={handleSaveQuote}
                    />
                  )}
                  {isWorkOrderModalOpen && (
                    <WorkOrderModal
                      order={editingOrder}
                      clients={clients}
                      services={services}
                      equipmentTags={equipmentTags}
                      users={users}
                      quotes={quotes}
                      onClose={() => { setIsWorkOrderModalOpen(false); setEditingOrder(null); }}
                      onSave={handleSaveWorkOrder}
                    />
                  )}
                  {isClientModalOpen && (
                    <ClientModal
                      client={editingClient}
                      companies={companies}
                      users={users}
                      onClose={() => { setIsClientModalOpen(false); setEditingClient(null); }}
                      onSave={handleSaveClient}
                    />
                  )}
                  {isContractModalOpen && (
                    <ContractModal
                      contract={editingContract}
                      clients={clients}
                      services={services}
                      onClose={() => { setIsContractModalOpen(false); setEditingContract(null); }}
                      onSave={handleSaveContract}
                    />
                  )}
                  {isServiceModalOpen && (
                    <ServiceModal
                      service={editingService}
                      onClose={() => { setIsServiceModalOpen(false); setEditingService(null); }}
                      onSave={handleSaveService}
                    />
                  )}
                  {isDailyReportModalOpen && (
                    <DailyReportModal
                      report={editingDailyReport}
                      workOrders={workOrders}
                      services={services}
                      teamMembers={teamMembers}
                      onClose={() => { setIsDailyReportModalOpen(false); setEditingDailyReport(null); }}
                      onSave={handleSaveDailyReport}
                    />
                  )}
                  {isTimeSheetModalOpen && (
                    <TimeSheetModal
                      report={editingTimeSheet}
                      workOrders={workOrders}
                      services={services}
                      dailyReports={Array.isArray(dailyReports) && dailyReports.length ? dailyReports : (Array.isArray(scopedDailyReports) ? scopedDailyReports : [])}
                      onClose={() => { setIsTimeSheetModalOpen(false); setEditingTimeSheet(null); }}
                      onSave={handleSaveTimeSheet}
                    />
                  )}
                  {isMeasurementBulletinModalOpen && (
                    <MeasurementBulletinModal
                      bulletin={editingMeasurementBulletin}
                      workOrders={workOrders}
                      initialWorkOrderId={bmPrefillWorkOrderId}
                      onClose={() => {
                        setIsMeasurementBulletinModalOpen(false);
                        setEditingMeasurementBulletin(null);
                        setBmPrefillWorkOrderId(undefined);
                      }}
                      onSave={handleSaveMeasurementBulletin}
                    />
                  )}
                  {isCompanyModalOpen && (
                    <CompanyModal
                      company={editingCompany}
                      onClose={() => { setIsCompanyModalOpen(false); setEditingCompany(null); }}
                      onSave={handleSaveCompany}
                    />
                  )}
                  {isUserModalOpen && (
                    <UserModal
                      user={editingUser}
                      companies={companies}
                      clients={clients}
                      onClose={() => { setIsUserModalOpen(false); setEditingUser(null); }}
                      onSave={handleSaveUser}
                    />
                  )}
                  {isTransactionModalOpen && (
                    <TransactionModal
                      transaction={editingTransaction}
                      workOrders={workOrders}
                      measurementBulletins={scopedMeasurementBulletins}
                      onClose={() => { setIsTransactionModalOpen(false); setEditingTransaction(null); }}
                      onSave={handleSaveTransaction}
                    />
                  )}
                  {isLaunchAssetModalOpen && (
                    <LaunchAssetModal
                      asset={editingLaunchAsset}
                      tags={equipmentTags}
                      clients={scopedClients}
                      defaultTagId={defaultAssetTagId}
                      onClose={() => {
                        setIsLaunchAssetModalOpen(false);
                        setEditingLaunchAsset(null);
                        setDefaultAssetTagId(undefined);
                      }}
                      onSave={handleSaveLaunchAsset}
                    />
                  )}
                  {isEquipmentModalOpen && (
                    <EquipmentTagModal
                      equipment={editingEquipment}
                      clients={clients}
                      onClose={() => { setIsEquipmentModalOpen(false); setEditingEquipment(null); }}
                      onSave={handleSaveEquipmentTag}
                    />
                  )}
                  {isTeamMemberModalOpen && (
                    <TeamMemberModal
                      member={editingTeamMember}
                      services={services}
                      onClose={() => { setIsTeamMemberModalOpen(false); setEditingTeamMember(null); }}
                      onSave={handleSaveTeamMember}
                    />
                  )}
                </>
              ) : (
              <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  company={company}
                  workOrders={scopedWorkOrders}
                  quotes={scopedQuotes}
                  clients={scopedClients}
                  transactions={transactions}
                  dailyReports={scopedDailyReports}
                  timeSheets={scopedTimeSheets}
                  measurementBulletins={scopedMeasurementBulletins}
                  currentUser={currentUser}
                  onOpenMenu={() => setIsMobileSidebarOpen(true)}
                  onNavigate={(tab) => navigateTo(tab)}
                  onNewWorkOrder={() => {
                    setEditingOrder(null);
                    setIsWorkOrderModalOpen(true);
                  }}
                  onNewQuote={() => {
                    setEditingQuote(null);
                    setIsQuoteModalOpen(true);
                  }}
                  onNewTransaction={() => {
                    setEditingTransaction(null);
                    setIsTransactionModalOpen(true);
                  }}
                  onNewDailyReport={() => {
                    setEditingDailyReport(null);
                    setIsDailyReportModalOpen(true);
                  }}
                  onNewTimeSheet={() => {
                    setEditingTimeSheet(null);
                    setIsTimeSheetModalOpen(true);
                  }}
                  onNewMeasurementBulletin={() => {
                    setEditingMeasurementBulletin(null);
                    setIsMeasurementBulletinModalOpen(true);
                  }}
                  onViewWorkOrderPrint={(order) => setPrintingOrder(order)}
                  onBackupDownload={handleBackupDownload}
                />
              )}

              {activeTab === 'workOrders' && (
                <WorkOrdersView
                  workOrders={scopedWorkOrders}
                  onNewOrder={() => {
                    setEditingOrder(null);
                    setIsWorkOrderModalOpen(true);
                  }}
                  onEditOrder={(order) => {
                    setEditingOrder(order);
                    setIsWorkOrderModalOpen(true);
                  }}
                  onDeleteOrder={handleDeleteWorkOrder}
                  onPrintOrder={(order) => setPrintingOrder(order)}
                  onUpdateStatus={handleUpdateOrderStatus}
                  onFaturarOrder={handleFaturarWorkOrder}
                />
              )}

              {activeTab === 'dailyReports' && (
                <DailyReportsView
                  reports={Array.isArray(scopedDailyReports) ? scopedDailyReports : []}
                  workOrders={Array.isArray(workOrders) ? workOrders : []}
                  onNewReport={() => {
                    setEditingDailyReport(null);
                    setIsDailyReportModalOpen(true);
                  }}
                  onEditReport={(rdo) => {
                    setEditingDailyReport(rdo);
                    setIsDailyReportModalOpen(true);
                  }}
                  onDeleteReport={handleDeleteDailyReport}
                  onPrintReport={(rdo) => setPrintingDailyReport(rdo)}
                  onPrintPhotoReport={(rdo) => setPrintingDailyPhotoReport(rdo)}
                />
              )}

              {activeTab === 'timeSheets' && (
                <TimeSheetsView
                  timeSheets={scopedTimeSheets}
                  onNewTimeSheet={() => {
                    setEditingTimeSheet(null);
                    setIsTimeSheetModalOpen(true);
                  }}
                  onEditTimeSheet={(dht) => {
                    setEditingTimeSheet(dht);
                    setIsTimeSheetModalOpen(true);
                  }}
                  onDeleteTimeSheet={handleDeleteTimeSheet}
                  onPrintTimeSheet={(dht) => setPrintingTimeSheet(dht)}
                />
              )}

              {activeTab === 'measurementBulletins' && (
                <MeasurementBulletinsView
                  bulletins={scopedMeasurementBulletins}
                  workOrders={scopedWorkOrders}
                  onNewBulletin={() => {
                    setEditingMeasurementBulletin(null);
                    setIsMeasurementBulletinModalOpen(true);
                  }}
                  onEditBulletin={(bm) => {
                    setEditingMeasurementBulletin(bm);
                    setIsMeasurementBulletinModalOpen(true);
                  }}
                  onDeleteBulletin={handleDeleteMeasurementBulletin}
                  onPrintBulletin={(bm) => setPrintingMeasurementBulletin(bm)}
                  onLaunchFinancial={(bm) => {
                    const net = Number(bm.netAmountToInvoice) || Number((bm as any).total) || 0;
                    const bmLabel = (bm as any).bulletinNumber || (bm as any).number || bm.id;
                    setEditingTransaction({
                      id: '',
                      type: 'income',
                      status: 'pending',
                      category: 'servico_os',
                      paymentMethod: 'Pix',
                      amount: net,
                      date: new Date().toISOString().slice(0, 10),
                      description: `Recebimento BM ${bmLabel}${bm.title ? ` — ${bm.title}` : ''}${bm.clientName ? ` (${bm.clientName})` : ''}`,
                      clientId: bm.clientId,
                      clientName: bm.clientName || '',
                      relatedWorkOrderId: bm.workOrderId,
                      relatedMeasurementBulletinId: bm.id,
                    } as any);
                    setIsTransactionModalOpen(true);
                  }}
                />
              )}

              {activeTab === 'quotes' && (
                <QuotesView
                  quotes={scopedQuotes}
                  companyName={company.name}
                  companies={companies}
                  onNewQuote={() => {
                    setEditingQuote(null);
                    setIsQuoteModalOpen(true);
                  }}
                  onEditQuote={(quote) => {
                    setEditingQuote(quote);
                    setIsQuoteModalOpen(true);
                  }}
                  onDeleteQuote={handleDeleteQuote}
                  onPrintQuote={(quote) => setPrintingQuote(quote)}
                  onPrintTechnicalQuote={(quote) => setPrintingTechQuote(quote)}
                  onConvertToWorkOrder={handleConvertQuoteToWorkOrder}
                  onOpenWorkOrder={handleOpenWorkOrderFromQuote}
                  onUpdateStatus={handleUpdateQuoteStatus}
                />
              )}

              {activeTab === 'clients' && (
                <ClientsView
                  clients={scopedClients}
                  companies={companies}
                  users={users}
                  workOrders={scopedWorkOrders}
                  quotes={scopedQuotes}
                  onNewClient={() => {
                    setEditingClient(null);
                    setIsClientModalOpen(true);
                  }}
                  onEditClient={(client) => {
                    setEditingClient(client);
                    setIsClientModalOpen(true);
                  }}
                  onDeleteClient={handleDeleteClient}
                  onNewWorkOrderForClient={handleNewWorkOrderForClient}
                />
              )}

              {activeTab === 'managerialReport' && (
                <ManagerialReportView
                  quotes={scopedQuotes}
                  workOrders={scopedWorkOrders}
                  dailyReports={dailyReports}
                  timeSheets={timeSheets}
                  measurementBulletins={measurementBulletins}
                  clients={scopedClients}
                  contracts={contracts}
                  companyName={company?.name}
                  onPrint={(rows, filters) => setPrintingManagerial({ rows, filters })}
                />
              )}

              {activeTab === 'financial' && (
                <FinancialView
                  transactions={transactions}
                  onNewTransaction={() => {
                    setEditingTransaction(null);
                    setIsTransactionModalOpen(true);
                  }}
                  onEditTransaction={(tx) => {
                    setEditingTransaction(tx);
                    setIsTransactionModalOpen(true);
                  }}
                  onDeleteTransaction={handleDeleteTransaction}
                  onToggleStatus={handleToggleTransactionStatus}
                />
              )}

              {activeTab === 'services' && (
                <ServicesView
                  services={services}
                  onNewService={() => {
                    setEditingService(null);
                    setIsServiceModalOpen(true);
                  }}
                  onEditService={(service) => {
                    setEditingService(service);
                    setIsServiceModalOpen(true);
                  }}
                  onDeleteService={handleDeleteService}
                />
              )}

                            {activeTab === 'contracts' && (
                <ContractsView
                  contracts={contracts}
                  onNew={() => {
                    setEditingContract(null);
                    setIsContractModalOpen(true);
                  }}
                  onEdit={(c) => {
                    setEditingContract(c);
                    setIsContractModalOpen(true);
                  }}
                  onDelete={handleDeleteContract}
                />
              )}

                            {activeTab === 'teamMembers' && (
                <TeamMembersView
                  members={teamMembers}
                  services={services}
                  onNew={() => {
                    setEditingTeamMember(null);
                    setIsTeamMemberModalOpen(true);
                  }}
                  onEdit={(m) => {
                    setEditingTeamMember(m);
                    setIsTeamMemberModalOpen(true);
                  }}
                  onDelete={handleDeleteTeamMember}
                />
              )}

{activeTab === 'equipmentTags' && (
                <EquipmentTagsView
                  equipmentTags={equipmentTags}
                  clients={scopedClients}
                  onNewTag={() => {
                    setEditingEquipment(null);
                    setIsEquipmentModalOpen(true);
                  }}
                  onEditTag={(e) => {
                    setEditingEquipment(e);
                    setIsEquipmentModalOpen(true);
                  }}
                  onDeleteTag={handleDeleteEquipmentTag}
                />
              )}

{activeTab === 'companies' && (
                <CompaniesView
                  companies={companies}
                  users={users}
                  clients={clients}
                  activeCompanyId={activeCompanyId}
                  onNewCompany={() => {
                    setEditingCompany(null);
                    setIsCompanyModalOpen(true);
                  }}
                  onEditCompany={(comp) => {
                    setEditingCompany(comp);
                    setIsCompanyModalOpen(true);
                  }}
                  onDeleteCompany={handleDeleteCompany}
                  onSetActiveCompany={handleSetActiveCompany}
                />
              )}

              {activeTab === 'users' && (
                <UsersView
                  users={users}
                  companies={companies}
                  clients={clients}
                  currentUser={currentUser}
                  onNewUser={() => {
                    setEditingUser(null);
                    setIsUserModalOpen(true);
                  }}
                  onEditUser={(usr) => {
                    setEditingUser(usr);
                    setIsUserModalOpen(true);
                  }}
                  onDeleteUser={handleDeleteUser}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  company={company}
                  themeId={themeId}
                  onThemeChange={handleThemeChange}
                  onBackupDownload={handleBackupDownload}
                  onBackupRestore={handleBackupRestore}
                  onRefreshData={async () => {
                    try {
                      await storage.reloadFromServer();
                      reloadData();
                      showToast('Dados recarregados do banco.');
                    } catch (e: any) {
                      showToast(`Falha ao recarregar: ${e?.message || e}`);
                    }
                  }}
                  onUpdateCompany={(comp) => {
                    storage.updateCompany(comp);
                    setCompany(storage.getCompany());
                    showToast('Dados da empresa atualizados!');
                  }}
                />
              )}

              {activeTab === 'billing' && (
                <BillingView onToast={showToast} />
              )}

              
              </>
              )}

            </>
          )}
        </main>

      {/* Rodapé fixo do sistema */}
      <footer className="no-print sticky bottom-0 z-50 border-t border-[#d9dde1] bg-white py-1.5 px-3 sm:px-4 text-[11px] text-[#6a6d70] shrink-0 shadow-[0_-1px_4px_rgba(0,0,0,0.06)]">
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-1">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0070f2] shrink-0" />
            <span className="truncate">AutoGestão · OS · RDO · DHT · BM · Orçamentos</span>
          </div>
          <div className="flex items-center gap-3 text-[#556b82] truncate">
            <span className="truncate">{company.legalName || company.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">CNPJ: {company.document || '—'}</span>
          </div>
        </div>
      </footer>
      </div>
      </div>{/* end flex row: sidebar + content */}

      {/* Modals */}












      {/* Print / PDF Modals */}
            



{printingOrder && (
        <WorkOrderPrintModal
          order={printingOrder}
          company={company}
          quoteNumber={
            (printingOrder as any).quoteNumber ||
            (printingOrder.quoteId
              ? (quotes.find((q) => q.id === printingOrder.quoteId)?.number ||
                 quotes.find((q) => q.id === printingOrder.quoteId)?.id)
              : undefined)
          }
          onClose={() => setPrintingOrder(null)}
        />
      )}

      {printingDailyPhotoReport && (
        <DailyReportPhotoPrintModal
          report={printingDailyPhotoReport}
          company={company}
          workOrders={workOrders}
          workOrderNumber={(() => {
            const r = printingDailyPhotoReport as any;
            const wo = workOrders.find((w) => w.id === r.workOrderId || w.number === r.workOrderId);
            return (wo?.number && wo.number !== wo.id ? wo.number : undefined) || r.workOrderNumber || wo?.number;
          })()}
          onClose={() => setPrintingDailyPhotoReport(null)}
        />
      )}

      {printingDailyReport && (
        <DailyReportPrintModal
          report={printingDailyReport}
          company={company}
          workOrderNumber={(() => {
            const woId = printingDailyReport.workOrderId;
            const stored = (printingDailyReport as any).workOrderNumber as string | undefined;
            const isInternal = (v?: string) => {
              const s = (v || '').trim();
              if (!s) return true;
              if (/^os_[a-z0-9]+(_[a-z0-9]+)+$/i.test(s)) return true;
              if (/^os_[a-z0-9]{8,}$/i.test(s)) return true;
              return false;
            };
            if (stored && !isInternal(stored)) return stored;
            if (!woId) return stored || undefined;
            const wo = workOrders.find((w) => w.id === woId || w.number === woId);
            if (wo?.number && !isInternal(wo.number)) return wo.number;
            return wo?.number || stored || woId;
          })()}
          onClose={() => setPrintingDailyReport(null)}
        />
      )}

      {printingTimeSheet && (
        <TimeSheetPrintModal
          report={printingTimeSheet}
          company={company}
          onClose={() => setPrintingTimeSheet(null)}
        />
      )}

      {printingMeasurementBulletin && (
        <MeasurementBulletinPrintModal
          bulletin={printingMeasurementBulletin}
          company={company}
          workOrderNumber={(() => {
            const bm = printingMeasurementBulletin as any;
            const pick = (v?: string) => {
              const s = (v || '').trim();
              if (!s || /^os[_-]/i.test(s)) return '';
              return s;
            };
            if (pick(bm.workOrderNumber)) return pick(bm.workOrderNumber);
            const wo = workOrders.find((w) => w.id === bm.workOrderId || w.number === bm.workOrderId);
            return pick(wo?.number) || wo?.number || bm.workOrderNumber || bm.workOrderId;
          })()}
          onClose={() => setPrintingMeasurementBulletin(null)}
        />
      )}

      {printingQuote && (
        <QuotePrintModal
          quote={printingQuote}
          company={company}
          onClose={() => setPrintingQuote(null)}
        />
      )}

      {printingManagerial && (
        <ManagerialReportPrintModal
          rows={printingManagerial.rows}
          filters={printingManagerial.filters}
          company={company}
          onClose={() => setPrintingManagerial(null)}
        />
      )}

      {printingTechQuote && (
        <TechnicalProposalPrintModal
          quote={printingTechQuote}
          company={company}
          onClose={() => setPrintingTechQuote(null)}
        />
      )}

      {showTour && currentUser && (
        <OnboardingTour
          user={currentUser}
          onFinish={() => {
            setShowTour(false);
            setCurrentUser((u) => ({ ...u, tourCompletedAt: new Date().toISOString() } as any));
          }}
          onNavigateTab={(tab) => {
            navigateTo(tab);
          }}
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-neutral-900 border border-neutral-700 p-3 shadow-2xl text-xs text-neutral-100 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="h-4 w-4 text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
