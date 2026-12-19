import React from 'react';
import {
  Client,
  CompanyProfile,
  DailyReport,
  MeasurementBulletin,
  Quote,
  SystemUser,
  TimeSheetReport,
  Transaction,
  WorkOrder,
} from '../types';
import { formatCurrency, formatDate, resolveWorkOrderNumber } from '../utils/formatters';
import { canUserCreateWorkOrder, canUserManageFinancial, getRoleInfo } from '../utils/permissions';
import {
  Wrench,
  FileText,
  DollarSign,
  TrendingUp,
  AlertCircle,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Camera,
  FileSpreadsheet,
  Shield,
  Eye,
} from 'lucide-react';

interface DashboardViewProps {
  company: CompanyProfile;
  workOrders: WorkOrder[];
  quotes: Quote[];
  clients: Client[];
  transactions: Transaction[];
  dailyReports: DailyReport[];
  timeSheets: TimeSheetReport[];
  measurementBulletins: MeasurementBulletin[];
  currentUser?: SystemUser;
  onNavigate: (tab: string) => void;
  onNewWorkOrder: () => void;
  onNewQuote: () => void;
  onNewTransaction: () => void;
  onNewDailyReport: () => void;
  onNewTimeSheet: () => void;
  onNewMeasurementBulletin: () => void;
  onViewWorkOrderPrint: (order: WorkOrder) => void;
  onBackupDownload: () => void;
  onOpenMenu?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  company,
  workOrders,
  quotes,
  clients,
  transactions,
  dailyReports,
  timeSheets,
  measurementBulletins,
  currentUser,
  onNavigate,
  onNewWorkOrder,
  onNewQuote,
  onNewTransaction,
  onNewDailyReport,
  onNewTimeSheet,
  onNewMeasurementBulletin,
  onViewWorkOrderPrint,
  onBackupDownload,
  onOpenMenu,
}) => {
  const canManageFinance = canUserManageFinancial(currentUser);
  const canCreateOS = canUserCreateWorkOrder(currentUser);
  const isRequester = currentUser?.role === 'requester';
  const roleInfo = getRoleInfo(currentUser?.role);

  // Financial calculations (only shown if authorized)
  const totalIncomePaid = transactions
    .filter((t) => t.type === 'income' && t.status === 'paid')
    .reduce((acc, t) => acc + t.amount, 0);

  const totalExpensePaid = transactions
    .filter((t) => t.type === 'expense' && t.status === 'paid')
    .reduce((acc, t) => acc + t.amount, 0);

  const currentCashBalance = totalIncomePaid - totalExpensePaid;

  const totalPendingReceivables = transactions
    .filter((t) => t.type === 'income' && t.status === 'pending')
    .reduce((acc, t) => acc + t.amount, 0);

  // Work Orders stats
  const activeOrders = workOrders.filter((w) => w.status === 'in_progress' || w.status === 'pending');
  const completedOrders = workOrders.filter((w) => w.status === 'completed');
  const totalRevenueAllOrders = workOrders.reduce((acc, w) => acc + w.totalPrice, 0);
  const averageTicket = workOrders.length > 0 ? totalRevenueAllOrders / workOrders.length : 0;

  // Quotes / Propostas
  const openQuotes = quotes.filter((q) =>
    ['draft', 'sent', 'approved', 'in_progress', 'converted'].includes(q.status),
  );
  const quotesValue = quotes.reduce((acc, q) => acc + (Number(q.totalAmount ?? q.total) || 0), 0);
  const quotesApproved = quotes.filter((q) =>
    q.status === 'approved' || q.status === 'converted' || q.status === 'in_progress' || q.status === 'invoiced',
  );
  const recentQuotes = [...quotes]
    .sort((a, b) => String(b.issueDate || b.createdAt || '').localeCompare(String(a.issueDate || a.createdAt || '')))
    .slice(0, 8);

  const quoteStatusLabel = (status: string) => {
    const map: Record<string, string> = {
      draft: 'Rascunho',
      sent: 'Enviada',
      approved: 'Aprovado',
      in_progress: 'Em andamento',
      invoiced: 'Faturado',
      converted: 'Aprovado (OS)',
      rejected: 'Recusado',
      expired: 'Expirado',
    };
    return map[status] || status;
  };

  // Measurement Bulletins stats
  const totalNetInvoiceableBM = measurementBulletins.reduce((acc, b) => acc + b.netAmountToInvoice, 0);
  const totalHoursWorkedDHT = timeSheets.reduce((acc, t) => acc + t.totalHours, 0);

  // Recent / Urgent Work Orders
  const urgentOrders = workOrders
    .filter((w) => w.status !== 'completed' && w.status !== 'cancelled')
    .slice(0, 5);

  return (
    <div className="space-y-4 p-1 sm:p-0 text-[var(--sap-text,#32363a)]">
      {/* Cabeçalho da Home — botão menu (não fica no shell do sistema) */}
      <div className="sap-object-header page-toolbar flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-4 py-3 sticky top-0 z-20">
        <div className="flex items-start gap-3 min-w-0">
          {onOpenMenu && (
            <button
              type="button"
              onClick={onOpenMenu}
              className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-[#d9dde1] bg-white text-[#32363a] hover:bg-[#eaecee] shrink-0"
              title="Abrir menu"
              aria-label="Abrir menu"
            >
              <span className="text-lg leading-none">☰</span>
            </button>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6a6d70]">
              <span>{company.name}</span>
              <span aria-hidden="true">·</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono ${roleInfo.badgeColor}`}>
                {roleInfo.label}
              </span>
            </div>
            <h1 className="text-xl font-bold text-[var(--sap-text-title,#1d2d3e)] mt-1 tracking-tight">
              {isRequester
                ? 'Portal do Solicitante'
                : currentUser?.role === 'technician'
                ? 'Painel Operacional'
                : currentUser?.role === 'finance'
                ? 'Painel Financeiro'
                : 'Painel Geral'}
            </h1>
            <p className="text-xs text-[#6a6d70] mt-0.5">
              Acompanhe OS, propostas, medições e indicadores do período.
            </p>
          </div>
        </div>
      </div>

      {/* KPI 4-Card Strip (Tabular Figures, Clean Single Elevation) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Card 1: Faturamento Recebido (if financial) OR Diários de Obra Emitidos (if operational/requester) */}
        {canManageFinance ? (
          <div className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-4">
            <div className="flex items-center justify-between text-[#6a6d70]">
              <span className="text-xs font-medium">Saldo em Caixa Real</span>
              <DollarSign className="h-4 w-4 text-[var(--sap-positive,#256f3a)]" />
            </div>
            <div className="mt-2">
              <span className="font-mono text-2xl font-bold tracking-tight text-[#1d2d3e] tabular-nums">
                {formatCurrency(currentCashBalance)}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-[#6a6d70]">
              <span className="flex items-center text-[var(--sap-positive,#256f3a)]">
                <ArrowUpRight className="h-3.5 w-3.5 mr-0.5" />
                {formatCurrency(totalIncomePaid)}
              </span>
              <span>/</span>
              <span className="flex items-center text-[var(--sap-negative,#aa0808)]">
                <ArrowDownRight className="h-3.5 w-3.5 mr-0.5" />
                {formatCurrency(totalExpensePaid)}
              </span>
            </div>
          </div>
        ) : (
          <div className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-4">
            <div className="flex items-center justify-between text-[#6a6d70]">
              <span className="text-xs font-medium">Diários de Obra (RDO)</span>
              <Camera className="h-4 w-4 text-[var(--sap-critical,#e76500)]" />
            </div>
            <div className="mt-2">
              <span className="font-mono text-2xl font-bold tracking-tight text-[var(--sap-critical,#e76500)] tabular-nums">
                {dailyReports.length}
              </span>
              <span className="text-xs text-[#6a6d70] ml-2">relatórios registrados</span>
            </div>
            <div className="mt-2 text-xs text-[#6a6d70] flex items-center gap-2">
              <span className="text-[var(--sap-positive,#256f3a)] font-semibold">
                {dailyReports.filter((r) => r.status === 'signed').length} validados
              </span>
              <span>·</span>
              <button
                onClick={() => onNavigate('dailyReports')}
                className="text-[var(--sap-critical,#e76500)] hover:underline cursor-pointer"
              >
                Ver fotos de campo →
              </button>
            </div>
          </div>
        )}

        {/* Card 2: Ordens de Serviço Ativas */}
        <div className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-4">
          <div className="flex items-center justify-between text-[#6a6d70]">
            <span className="text-xs font-medium">Ordens de Serviço Ativas</span>
            <Wrench className="h-4 w-4 text-[var(--sap-critical,#e76500)]" />
          </div>
          <div className="mt-2">
            <span className="font-mono text-2xl font-bold tracking-tight text-[#1d2d3e] tabular-nums">
              {activeOrders.length}
            </span>
            <span className="text-xs text-[#6a6d70] ml-2">de {workOrders.length} total</span>
          </div>
          <div className="mt-2 text-xs text-[#6a6d70]">
            <span>{completedOrders.length} concluídas</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>Ticket médio {formatCurrency(averageTicket)}</span>
          </div>
        </div>


        {/* Card: Orçamentos / Propostas */}
        <div
          className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-4 cursor-pointer hover:border-[#0070f2]/40 transition-colors"
          onClick={() => onNavigate('quotes')}
        >
          <div className="flex items-center justify-between text-[#6a6d70]">
            <span className="text-xs font-medium">Orçamentos / Propostas</span>
            <FileText className="h-4 w-4 text-[var(--sap-link,#0064d9)]" />
          </div>
          <div className="mt-2">
            <span className="font-mono text-2xl font-bold tracking-tight text-[var(--sap-link,#0064d9)] tabular-nums">
              {openQuotes.length}
            </span>
            <span className="text-xs text-[#6a6d70] ml-2">em aberto de {quotes.length}</span>
          </div>
          <div className="mt-2 text-xs text-[#6a6d70] flex flex-wrap gap-x-2 gap-y-0.5">
            <span className="text-[var(--sap-positive,#256f3a)] font-semibold">{formatCurrency(quotesValue)}</span>
            <span aria-hidden="true">·</span>
            <span>{quotesApproved.length} aprovadas/andamento</span>
            <span aria-hidden="true">·</span>
            <span className="text-[var(--sap-link,#0064d9)] hover:underline">Ver propostas →</span>
          </div>
        </div>

        {/* Card 3: Boletins de Medição */}
        <div className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-4">
          <div className="flex items-center justify-between text-[#6a6d70]">
            <span className="text-xs font-medium">Medições Liberadas (BM)</span>
            <FileSpreadsheet className="h-4 w-4 text-[var(--sap-positive,#256f3a)]" />
          </div>
          <div className="mt-2">
            <span className="font-mono text-2xl font-bold tracking-tight text-[var(--sap-positive,#256f3a)] tabular-nums">
              {formatCurrency(totalNetInvoiceableBM)}
            </span>
          </div>
          <div className="mt-2 text-xs text-[#6a6d70]">
            <span>{measurementBulletins.length} boletins apurados</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <button
              onClick={() => onNavigate('measurementBulletins')}
              className="text-[var(--sap-critical,#e76500)] hover:underline"
            >
              Ver medições
            </button>
          </div>
        </div>

      </div>


      {/* Listagem: Orçamentos / Propostas recentes */}
      <div className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#1d2d3e] flex items-center gap-2">
              <FileText className="h-4 w-4 text-[var(--sap-link,#0064d9)]" />
              Orçamentos / Propostas recentes
            </h2>
            <p className="text-xs text-[#6a6d70] mt-0.5">
              Últimas propostas comerciais — status refletindo OS, RDO/DHT e BM
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isRequester && (
              <button
                onClick={onNewQuote}
                className="flex items-center gap-1 rounded-lg bg-[#0070f2] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0060d1]"
              >
                <Plus className="h-3.5 w-3.5" />
                Nova proposta
              </button>
            )}
            <button
              onClick={() => onNavigate('quotes')}
              className="text-[11px] text-[var(--sap-link,#0064d9)] hover:underline font-medium"
            >
              Ver todas →
            </button>
          </div>
        </div>
        {recentQuotes.length === 0 ? (
          <p className="text-xs text-[#6a6d70] py-6 text-center">Nenhum orçamento cadastrado ainda.</p>
        ) : (
          <div className="overflow-x-auto -mx-1">
            <table className="w-full text-left text-xs">
              <thead className="text-[#6a6d70] border-b border-[#d9dde1]">
                <tr>
                  <th className="py-2 px-2 font-semibold">Número</th>
                  <th className="py-2 px-2 font-semibold">Data</th>
                  <th className="py-2 px-2 font-semibold">Cliente</th>
                  <th className="py-2 px-2 font-semibold">Título</th>
                  <th className="py-2 px-2 font-semibold">Status</th>
                  <th className="py-2 px-2 font-semibold text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d9dde1]">
                {recentQuotes.map((q) => (
                  <tr
                    key={q.id}
                    className="hover:bg-[#f5f6f7] cursor-pointer"
                    onClick={() => onNavigate('quotes')}
                  >
                    <td className="py-2 px-2 font-mono text-[#32363a]">{q.number || q.id}</td>
                    <td className="py-2 px-2 text-[#6a6d70]">
                      {q.issueDate || q.createdAt ? formatDate(String(q.issueDate || q.createdAt).slice(0, 10)) : '—'}
                    </td>
                    <td className="py-2 px-2 text-[#32363a]">{q.clientName || '—'}</td>
                    <td className="py-2 px-2 text-[#6a6d70] max-w-[200px] truncate">{q.title || '—'}</td>
                    <td className="py-2 px-2">
                      <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#f5f6f7] text-[#556b82] border border-[#d9dde1]">
                        {quoteStatusLabel(q.status)}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-right font-mono font-semibold text-[#1d2d3e]">
                      {formatCurrency(Number(q.totalAmount ?? q.total) || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Main Grid: Active Work Orders + Operational Field Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Active & Urgent Work Orders Table */}
        <div className="lg:col-span-2 sap-tile rounded-lg border border-[#d9dde1] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[var(--sap-text-title,#1d2d3e)]">
                Ordens de Serviço em Andamento e Foco
              </h2>
              <p className="text-xs text-[#6a6d70]">
                Acompanhe o status e a entrega dos serviços em campo
              </p>
            </div>
            <button
              onClick={() => onNavigate('workOrders')}
              className="text-xs font-medium text-[var(--sap-critical,#e76500)] hover:text-amber-300"
            >
              Ver todas ({workOrders.length}) →
            </button>
          </div>

          {urgentOrders.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#d9dde1] p-8 text-center text-xs text-[#6a6d70]">
              Nenhuma ordem de serviço pendente no momento.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#d9dde1] text-[#6a6d70]">
                    <th className="py-2.5 px-3 font-medium">OS</th>
                    <th className="py-2.5 px-3 font-medium">Cliente & Objeto</th>
                    <th className="py-2.5 px-3 font-medium">Técnico</th>
                    <th className="py-2.5 px-3 font-medium">Previsão</th>
                    <th className="py-2.5 px-3 font-medium text-right">Valor</th>
                    <th className="py-2.5 px-3 font-medium text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d9dde1]/60">
                  {urgentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#f5f6f7] transition-colors">
                      <td className="py-3 px-3 font-mono font-semibold text-[var(--sap-critical,#e76500)] whitespace-nowrap">
                        {resolveWorkOrderNumber({ workOrderId: order.id, workOrderNumber: (order as any).number, workOrders: [order] }) || (order as any).number || order.id}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-[#32363a] line-clamp-1">{order.title}</div>
                        <div className="text-[11px] text-[#6a6d70]">{order.clientName}</div>
                      </td>
                      <td className="py-3 px-3 text-[#556b82] whitespace-nowrap">
                        {order.technician}
                      </td>
                      <td className="py-3 px-3 font-mono text-[#6a6d70] whitespace-nowrap">
                        {formatDate(order.expectedEndDate)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-medium text-[#32363a] tabular-nums whitespace-nowrap">
                        {formatCurrency(order.totalPrice)}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => onViewWorkOrderPrint(order)}
                          className="rounded px-2 py-1 text-[11px] font-medium text-[var(--sap-critical,#e76500)] hover:bg-[#f5f6f7] hover:text-amber-300"
                        >
                          Imprimir / PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right 1 Col: Operational Field Shortcuts & Quick Status */}
        <div className="space-y-2">
          {/* Box 1: Field Documentation Modules */}
          <div className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#1d2d3e] flex items-center gap-2">
              <Camera className="h-4 w-4 text-[var(--sap-critical,#e76500)]" />
              Documentação Técnica de Campo
            </h3>
            <div className="space-y-2.5 text-xs">
              <div
                onClick={() => onNavigate('dailyReports')}
                className="p-3 rounded-lg bg-[#f5f6f7] border border-[#d9dde1] flex items-start justify-between cursor-pointer hover:bg-[var(--sapHoverColor,#eaecee)] transition-colors"
              >
                <div>
                  <p className="font-semibold text-[#32363a]">Relatório Diário de Obra (RDO)</p>
                  <p className="text-[#6a6d70] text-[11px] mt-0.5">
                    {dailyReports.length} relatórios com fotos e controle de efetivo
                  </p>
                </div>
                <span className="text-[var(--sap-critical,#e76500)] text-xs font-semibold">Abrir →</span>
              </div>

              <div
                onClick={() => onNavigate('timeSheets')}
                className="p-3 rounded-lg bg-[#f5f6f7] border border-[#d9dde1] flex items-start justify-between cursor-pointer hover:bg-[var(--sapHoverColor,#eaecee)] transition-colors"
              >
                <div>
                  <p className="font-semibold text-[#32363a]">Demonstrativo de Horas (DHT)</p>
                  <p className="text-[#6a6d70] text-[11px] mt-0.5">
                    {timeSheets.length} espelhos de horas para faturamento de mão de obra
                  </p>
                </div>
                <span className="text-[var(--sap-brand,#0070f2)] text-xs font-semibold">Abrir →</span>
              </div>

              <div
                onClick={() => onNavigate('measurementBulletins')}
                className="p-3 rounded-lg bg-[#f5f6f7] border border-[#d9dde1] flex items-start justify-between cursor-pointer hover:bg-[var(--sapHoverColor,#eaecee)] transition-colors"
              >
                <div>
                  <p className="font-semibold text-[#32363a]">Boletim de Medição (BM)</p>
                  <p className="text-[#6a6d70] text-[11px] mt-0.5">
                    {measurementBulletins.length} medições com cálculo de avanço e retenções
                  </p>
                </div>
                <span className="text-[var(--sap-positive,#256f3a)] text-xs font-semibold">Abrir →</span>
              </div>
            </div>
          </div>

          {/* Box 2: Quick Cash In/Out Summary */}
          <div className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--sap-text-title,#1d2d3e)]">Últimos Lançamentos Financeiros</h3>
              <button
                onClick={onNewTransaction}
                className="text-[11px] text-[var(--sap-critical,#e76500)] hover:underline"
              >
                + Lançamento
              </button>
            </div>
            <div className="space-y-2">
              {transactions.slice(0, 3).map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between p-2 rounded bg-[#f5f6f7] text-xs"
                >
                  <div className="line-clamp-1 pr-2">
                    <p className="text-[#32363a] font-medium truncate">{tx.description}</p>
                    <p className="text-[10px] text-[#6a6d70]">{formatDate(tx.date)}</p>
                  </div>
                  <span
                    className={`font-mono font-semibold tabular-nums shrink-0 ${
                      tx.type === 'income' ? 'text-[var(--sap-positive,#256f3a)]' : 'text-[var(--sap-negative,#aa0808)]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'} {formatCurrency(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
