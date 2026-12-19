import React, { useState, useMemo } from 'react';
import { Company, Quote, QuoteStatus } from '../types';
import { createWhatsAppLink, formatCurrency, formatDate } from '../utils/formatters';
import { storage } from '../services/storage';
import {
  Search,
  Plus,
  Printer,
  Edit2,
  Trash2,
  ArrowRightCircle,
  MessageSquare,
  FileText,
  CheckCircle2,
  FileSpreadsheet,
  Briefcase,
  Building2,
  Tag,
  Layers,
  ListFilter,
  TrendingUp,
  DollarSign,
  CheckCheck,
} from 'lucide-react';

interface QuotesViewProps {
  quotes: Quote[];
  companyName: string;
  companies?: Company[];
  onNewQuote: () => void;
  onEditQuote: (quote: Quote) => void;
  onDeleteQuote: (id: string) => void;
  onPrintQuote: (quote: Quote) => void;
  onPrintTechnicalQuote?: (quote: Quote) => void;
  onConvertToWorkOrder: (quoteId: string) => void;
  onOpenWorkOrder?: (workOrderId: string) => void;
  onUpdateStatus: (quote: Quote, status: QuoteStatus) => void;
}

type ViewMode = 'list' | 'by_contract' | 'by_project';

export const QuotesView: React.FC<QuotesViewProps> = ({
  quotes,
  companyName,
  companies = [],
  onNewQuote,
  onEditQuote,
  onDeleteQuote,
  onPrintQuote,
  onPrintTechnicalQuote,
  onConvertToWorkOrder,
  onOpenWorkOrder,
  onUpdateStatus,
}) => {

  const resolveOsNumber = (woId?: string | null) => {
    if (!woId) return '';
    try {
      const list = storage.getWorkOrders?.() || [];
      const wo = list.find((w: any) => w.id === woId);
      return (wo?.number || wo?.id || woId) as string;
    } catch {
      return woId;
    }
  };


  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedContract] = useState<string>('all');
  const [selectedProject] = useState<string>('all');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('all');
  const [viewMode] = useState<ViewMode>('list');

  // Extract unique contracts and projects for filters
  const uniqueContracts = useMemo(() => {
    const list: string[] = [];
    quotes.forEach((q) => {
      const c = q.contractNumber?.trim();
      if (c && !list.includes(c)) list.push(c);
    });
    return list.sort();
  }, [quotes]);

  const uniqueProjects = useMemo(() => {
    const list: string[] = [];
    quotes.forEach((q) => {
      const p = q.projectName?.trim();
      if (p && !list.includes(p)) list.push(p);
    });
    return list.sort();
  }, [quotes]);

  // Filtered quotes based on search and selected criteria
  const filteredQuotes = useMemo(() => {
    return quotes.filter((q) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        !term ||
        q.id.toLowerCase().includes(term) ||
        q.title.toLowerCase().includes(term) ||
        q.clientName.toLowerCase().includes(term) ||
        (q.contractNumber && q.contractNumber.toLowerCase().includes(term)) ||
        (q.projectName && q.projectName.toLowerCase().includes(term)) ||
        (q.projectCode && q.projectCode.toLowerCase().includes(term)) ||
        (q.purchaseOrderNumber && q.purchaseOrderNumber.toLowerCase().includes(term));

      const matchesStatus = statusFilter === 'all' || q.status === statusFilter;
      const matchesContract =
        selectedContract === 'all' ||
        (selectedContract === 'none' && !q.contractNumber) ||
        q.contractNumber === selectedContract;
      const matchesProject =
        selectedProject === 'all' ||
        (selectedProject === 'none' && !q.projectName) ||
        q.projectName === selectedProject;
      const matchesCompany =
        selectedCompanyId === 'all' || q.companyId === selectedCompanyId;

      return matchesSearch && matchesStatus && matchesContract && matchesProject && matchesCompany;
    });
  }, [quotes, searchTerm, statusFilter, selectedContract, selectedProject, selectedCompanyId]);

  // Financial KPI calculations
  const totalAmountAll = useMemo(
    () => filteredQuotes.reduce((acc, q) => acc + (q.totalAmount || 0), 0),
    [filteredQuotes]
  );

  const totalApprovedAmount = useMemo(
    () =>
      filteredQuotes
        .filter((q) => q.status === 'approved' || q.status === 'converted')
        .reduce((acc, q) => acc + (q.totalAmount || 0), 0),
    [filteredQuotes]
  );

  const convertedCount = useMemo(
    () => filteredQuotes.filter((q) => !!q.convertedWorkOrderId).length,
    [filteredQuotes]
  );

  // Grouped datasets
  const quotesByContract = useMemo(() => {
    const map = new Map<string, Quote[]>();
    filteredQuotes.forEach((q) => {
      const key = q.contractNumber?.trim() || 'Sem Contrato Vinculado';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(q);
    });
    return Array.from(map.entries());
  }, [filteredQuotes]);

  const quotesByProject = useMemo(() => {
    const map = new Map<string, Quote[]>();
    filteredQuotes.forEach((q) => {
      const key = q.projectName?.trim() || 'Sem Projeto Vinculado';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(q);
    });
    return Array.from(map.entries());
  }, [filteredQuotes]);

  const getStatusBadge = (status: QuoteStatus) => {
    switch (status) {
      case 'approved':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Aprovado</span>;
      case 'sent':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">Enviado</span>;
      case 'rejected':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-red-500/10 text-red-400 border border-red-500/20">Recusado</span>;
      case 'converted':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">Aprovado (OS)</span>;
      case 'in_progress':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-sky-500/10 text-sky-400 border border-sky-500/20">Em andamento</span>;
      case 'invoiced':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-violet-500/10 text-violet-400 border border-violet-500/20">Faturado</span>;
      case 'draft':
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#f5f6f7] text-[#6a6d70] border border-[#d9dde1]">Rascunho</span>;
    }
  };

  const handleWhatsApp = (quote: Quote) => {
    const text = `Olá, ${quote.clientName}! Segue a proposta comercial ${quote.id} (${companyName}):\n\n📌 *${quote.title}*${quote.contractNumber ? `\n📑 *Contrato:* ${quote.contractNumber}` : ''}${quote.projectName ? `\n🏗️ *Projeto:* ${quote.projectName}` : ''}\n💰 *Valor:* ${formatCurrency(quote.totalAmount)}\n⏱ *Prazo:* ${quote.executionDays} dias úteis\n\nPodemos confirmar o início dos trabalhos?`;
    window.open(createWhatsAppLink(quote.clientPhone || '', text), '_blank');
  };

  const getCompanyName = (compId?: string) => {
    if (!compId) return null;
    const found = companies.find((c) => c.id === compId);
    return found ? found.name : null;
  };

  return (
    <div className="space-y-2">
      <div className="page-toolbar space-y-1">
      {/* Header */}
      <div className="page-toolbar sticky top-0 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[#d9dde1] rounded-lg px-4 py-3 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-[var(--sap-text-title,#1d2d3e)] tracking-tight">Orçamentos e Propostas Comerciais</h1>
            <span className="rounded-full bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
              Por Contrato & Projeto
            </span>
          </div>
          <p className="text-xs text-[#6a6d70] mt-0.5">
            Elabore propostas técnicas detalhadas com amarração por Contrato, WBS do Projeto e conversão em OS
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onNewQuote}
            className="flex items-center gap-1.5 sap-btn-emphasized rounded-lg bg-[var(--sap-brand,#0070f2)] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--sap-brand-hover,#0064d9)] shadow-sm shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Novo Orçamento
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-4 space-y-1">
          <div className="flex items-center justify-between text-[#6a6d70]">
            <span className="text-xs font-medium">Total Filtrado</span>
            <DollarSign className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-lg font-bold font-mono text-[#1d2d3e]">
            {formatCurrency(totalAmountAll)}
          </div>
          <div className="text-[11px] text-[#6a6d70]">
            {filteredQuotes.length} proposta{filteredQuotes.length !== 1 ? 's' : ''} encontrada{filteredQuotes.length !== 1 ? 's' : ''}
          </div>
        </div>

        <div className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-4 space-y-1">
          <div className="flex items-center justify-between text-[#6a6d70]">
            <span className="text-xs font-medium">Aprovado / Fechado</span>
            <CheckCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-lg font-bold font-mono text-emerald-400">
            {formatCurrency(totalApprovedAmount)}
          </div>
          <div className="text-[11px] text-[#6a6d70]">
            {totalAmountAll > 0
              ? `${Math.round((totalApprovedAmount / totalAmountAll) * 100)}% de conversão financeira`
              : 'Sem dados'}
          </div>
        </div>

        <div className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-4 space-y-1">
          <div className="flex items-center justify-between text-[#6a6d70]">
            <span className="text-xs font-medium">Contratos Ativos</span>
            <FileSpreadsheet className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-lg font-bold font-mono text-[#1d2d3e]">
            {uniqueContracts.length}
          </div>
          <div className="text-[11px] text-[#6a6d70]">
            {uniqueProjects.length} projeto{uniqueProjects.length !== 1 ? 's' : ''} vinculado{uniqueProjects.length !== 1 ? 's' : ''}
          </div>
        </div>

        <div className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-4 space-y-1">
          <div className="flex items-center justify-between text-[#6a6d70]">
            <span className="text-xs font-medium">Convertidas em OS</span>
            <ArrowRightCircle className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-lg font-bold font-mono text-[#1d2d3e]">
            {convertedCount}
          </div>
          <div className="text-[11px] text-[#6a6d70]">
            {filteredQuotes.length > 0
              ? `${Math.round((convertedCount / filteredQuotes.length) * 100)}% das propostas`
              : '0%'}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-lg border border-[#d9dde1] bg-white p-3 space-y-2 shadow-sm">
        {/* Top search & status tabs */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6a6d70]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por proposta, cliente, contrato (CT), projeto ou WBS..."
              className="w-full rounded-lg border border-[#d9dde1] bg-white pl-9 pr-3 py-2 text-xs text-[#1d2d3e] placeholder-[#89919a] focus:border-[var(--sap-brand,#0070f2)] focus:outline-none"
            />
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
            {[
              { id: 'all', label: 'Todos', count: quotes.length },
              { id: 'sent', label: 'Enviados', count: quotes.filter((q) => q.status === 'sent').length },
              { id: 'approved', label: 'Aprovados', count: quotes.filter((q) => q.status === 'approved').length },
              { id: 'converted', label: 'Com OS', count: quotes.filter((q) => !!q.convertedWorkOrderId).length },
              { id: 'draft', label: 'Rascunhos', count: quotes.filter((q) => q.status === 'draft').length },
              { id: 'rejected', label: 'Recusados', count: quotes.filter((q) => q.status === 'rejected').length },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-[var(--sap-brand-soft,#e8f3ff)] text-[var(--sap-brand,#0070f2)] border border-[var(--sap-brand,#0070f2)]/30 font-semibold'
                    : 'text-[#6a6d70] hover:text-[#32363a]'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
        </div>

        {/* Filial (se houver mais de uma) */}
        {companies.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#d9dde1]/70 text-xs">
            <div className="flex items-center gap-1.5 bg-[#f5f6f7] px-2.5 py-1.5 rounded-lg border border-[#d9dde1]">
              <Building2 className="w-3.5 h-3.5 text-[#6a6d70] shrink-0" />
              <select
                value={selectedCompanyId}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
                className="bg-transparent text-[#32363a] focus:outline-none cursor-pointer pr-1"
              >
                <option value="all">Todas as Filiais ({companies.length})</option>
                {companies.map((comp) => (
                  <option key={comp.id} value={comp.id}>
                    {comp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      </div>

      {/* Main Content Area */}
      {filteredQuotes.length === 0 ? (
        <div className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-12 text-center space-y-3 shadow-sm">
          <FileText className="h-10 w-10 text-[#6a6d70] mx-auto" />
          <p className="text-sm font-medium text-[#556b82]">Nenhum orçamento encontrado.</p>
          <p className="text-xs text-[#6a6d70] max-w-sm mx-auto">
            Crie propostas técnicas vinculadas a contratos industriais, projetos específicos e gere ordens de serviço.
          </p>
          <button
            onClick={onNewQuote}
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-[#1d2d3e] hover:bg-amber-400 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Criar Primeiro Orçamento
          </button>
        </div>
      ) : viewMode === 'list' ? (
        /* Standard Table View */
        <div className="sap-tile rounded-lg border border-[#d9dde1] bg-white overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/90 border-b border-[#d9dde1] text-[#6a6d70]">
                <tr>
                  <th className="py-3 px-4 font-semibold w-32">Nº Proposta</th>
                  <th className="py-3 px-4 font-semibold">Objeto, Cliente & Vínculo</th>
                  <th className="py-3 px-4 font-semibold w-32">Status</th>
                  <th className="py-3 px-4 font-semibold w-24">Emissão</th>
                  <th className="py-3 px-4 font-semibold w-24">Validade</th>
                  <th className="py-3 px-4 font-semibold text-right w-36">Valor Total</th>
                  <th className="py-3 px-4 font-semibold text-right w-44">Ações & Conversão</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d9dde1]/60">
                {filteredQuotes.map((quote) => {
                  const compName = getCompanyName(quote.companyId);
                  return (
                    <tr key={quote.id} className="hover:bg-[#f5f6f7] transition-colors">
                      {/* ID */}
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400 whitespace-nowrap">
                        {quote.id}
                        {quote.convertedWorkOrderId && (
                          <div className="text-[10px] text-emerald-400 font-normal mt-0.5">
                            Gerou {resolveOsNumber(quote.convertedWorkOrderId)}
                          </div>
                        )}
                      </td>

                      {/* Title, Client & Contract / Project Badges */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#1d2d3e] line-clamp-1">{quote.title}</div>
                        <div className="text-[11px] text-[#6a6d70] mt-0.5">
                          {quote.clientName} · Prazo: {quote.executionDays} dias úteis
                        </div>

                        {/* Contract, Project, WBS Badges */}
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          {quote.contractNumber && (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-amber-400">
                              <FileSpreadsheet className="w-3 h-3" />
                              {quote.contractNumber}
                            </span>
                          )}

                          {quote.projectName && (
                            <span className="inline-flex items-center gap-1 rounded bg-cyan-500/10 border border-cyan-500/30 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300">
                              <Briefcase className="w-3 h-3" />
                              {quote.projectName}
                              {quote.projectCode && (
                                <span className="text-cyan-400 font-mono">({quote.projectCode})</span>
                              )}
                              {quote.purchaseOrderNumber && (
                                <span className="text-sky-400 font-mono text-[10px]">OC {quote.purchaseOrderNumber}</span>
                              )}
                            </span>
                          )}

                          {compName && companies.length > 1 && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#f5f6f7] border border-[#d9dde1] px-1.5 py-0.5 text-[10px] text-[#556b82]">
                              <Building2 className="w-3 h-3 text-[#6a6d70]" />
                              {compName}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
                          value={quote.status}
                          onChange={(e) => onUpdateStatus(quote, e.target.value as QuoteStatus)}
                          className="bg-[#f5f6f7] border border-[#d9dde1] text-[#32363a] rounded px-2 py-1 text-xs focus:outline-none focus:border-[var(--sap-brand,#0070f2)] cursor-pointer"
                        >
                          <option value="draft">Rascunho</option>
                          <option value="sent">Enviado</option>
                          <option value="approved">Aprovado</option>
                          <option value="rejected">Recusado</option>
                        </select>
                      </td>

                      {/* Date */}
                      <td className="py-3.5 px-4 font-mono text-[#6a6d70] whitespace-nowrap">
                        {formatDate(quote.issueDate)}
                      </td>

                      {/* Validity */}
                      <td className="py-3.5 px-4 font-mono text-[#6a6d70] whitespace-nowrap">
                        {formatDate(quote.validUntil)}
                      </td>

                      {/* Total */}
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-[#1d2d3e] tabular-nums whitespace-nowrap">
                        {formatCurrency(quote.totalAmount)}
                        <div className="text-[10px] text-emerald-400 font-normal">
                          Margem: {formatCurrency(quote.estimatedProfit)}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {!quote.convertedWorkOrderId ? (
                            <button
                              onClick={() => onConvertToWorkOrder(quote.id)}
                              title="Transformar este orçamento em Ordem de Serviço ativa"
                              className="flex items-center gap-1 rounded bg-amber-500/10 border border-amber-500/30 px-2 py-1 text-[11px] font-semibold text-amber-400 hover:bg-amber-500 hover:text-[#1d2d3e] transition-colors cursor-pointer"
                            >
                              <ArrowRightCircle className="h-3.5 w-3.5" />
                              Gerar OS
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => quote.convertedWorkOrderId && onOpenWorkOrder?.(quote.convertedWorkOrderId)}
                              title="Abrir Ordem de Serviço"
                              className="flex items-center gap-1 rounded bg-emerald-500/10 border border-emerald-500/30 px-2 py-1 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-500 hover:text-[#1d2d3e] transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              OS Ativa
                            </button>
                          )}

                          {quote.clientPhone && (
                            <button
                              onClick={() => handleWhatsApp(quote)}
                              title="Enviar resumo por WhatsApp"
                              className="p-1.5 text-[#6a6d70] hover:text-emerald-400 hover:bg-[#f5f6f7] rounded transition-colors cursor-pointer"
                            >
                              <MessageSquare className="h-4 w-4" />
                            </button>
                          )}

                          <button
                            onClick={() => onPrintQuote(quote)}
                            title="Imprimir Proposta Comercial (PDF)"
                            className="p-1.5 text-[#6a6d70] hover:text-amber-400 hover:bg-[#f5f6f7] rounded transition-colors cursor-pointer"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                          {onPrintTechnicalQuote && (
                            <button
                              onClick={() => onPrintTechnicalQuote(quote)}
                              title="Imprimir Proposta Técnica (PDF)"
                              className="p-1.5 text-[#6a6d70] hover:text-sky-400 hover:bg-[#f5f6f7] rounded transition-colors cursor-pointer"
                            >
                              <FileText className="h-4 w-4" />
                            </button>
                          )}

                          <button
                            onClick={() => onEditQuote(quote)}
                            title="Editar Proposta"
                            className="p-1.5 text-[#6a6d70] hover:text-[#32363a] hover:bg-[#f5f6f7] rounded transition-colors cursor-pointer"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>

                          <button
                            onClick={() => {
                              if (confirm(`Deseja excluir a proposta ${quote.id}?`)) {
                                onDeleteQuote(quote.id);
                              }
                            }}
                            title="Excluir Orçamento"
                            className="p-1.5 text-[#6a6d70] hover:text-red-400 hover:bg-[#f5f6f7] rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : false && viewMode === 'by_contract' ? (
        /* Grouped by Contract View */
        <div className="space-y-4 text-[var(--sap-text,#32363a)]">
          {quotesByContract.map(([contractNum, contractQuotes]) => {
            const subtotal = contractQuotes.reduce((acc, q) => acc + (q.totalAmount || 0), 0);
            const approvedSubtotal = contractQuotes
              .filter((q) => q.status === 'approved' || q.status === 'converted')
              .reduce((acc, q) => acc + (q.totalAmount || 0), 0);

            return (
              <div
                key={contractNum}
                className="sap-tile rounded-lg border border-[#d9dde1] bg-white overflow-hidden shadow-sm"
              >
                {/* Contract Group Header */}
                <div className="p-4 bg-black/40 border-b border-[#d9dde1] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      <FileSpreadsheet className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-[#1d2d3e] font-mono">
                          {contractNum}
                        </h3>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#f5f6f7] text-[#556b82]">
                          {contractQuotes.length} proposta{contractQuotes.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <p className="text-xs text-[#6a6d70] mt-0.5">
                        Cliente: {contractQuotes[0]?.clientName || 'Diversos'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs">
                    <div>
                      <span className="text-[#6a6d70] block text-[10px] uppercase font-bold">Total Orçado</span>
                      <span className="font-mono font-bold text-[#1d2d3e] text-sm">
                        {formatCurrency(subtotal)}
                      </span>
                    </div>
                    <div className="border-l border-[#d9dde1] pl-4">
                      <span className="text-[#6a6d70] block text-[10px] uppercase font-bold">Aprovado</span>
                      <span className="font-mono font-bold text-emerald-400 text-sm">
                        {formatCurrency(approvedSubtotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Proposals in this Contract */}
                <div className="divide-y divide-[#d9dde1]/60">
                  {contractQuotes.map((q) => (
                    <div
                      key={q.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#f5f6f7] transition-colors text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-amber-400">{q.id}</span>
                          <span className="font-semibold text-[#1d2d3e]">{q.title}</span>
                          {getStatusBadge(q.status)}
                        </div>
                        <div className="flex items-center gap-3 text-[#6a6d70] text-[11px]">
                          {q.projectName && (
                            <span className="flex items-center gap-1 text-cyan-300">
                              <Briefcase className="w-3 h-3" />
                              {q.projectName}
                            </span>
                          )}
                          <span>Emissão: {formatDate(q.issueDate)}</span>
                          <span>Prazo: {q.executionDays} dias</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <div className="text-right">
                          <span className="font-mono font-bold text-[#1d2d3e] text-sm">
                            {formatCurrency(q.totalAmount)}
                          </span>
                          <span className="block text-[10px] text-emerald-400">
                            Margem: {formatCurrency(q.estimatedProfit)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          {!q.convertedWorkOrderId ? (
                            <button
                              onClick={() => onConvertToWorkOrder(q.id)}
                              className="rounded bg-amber-500/10 border border-amber-500/30 px-2 py-1 text-[11px] font-semibold text-amber-400 hover:bg-amber-500 hover:text-[#1d2d3e] transition-colors cursor-pointer"
                            >
                              Gerar OS
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => q.convertedWorkOrderId && onOpenWorkOrder?.(q.convertedWorkOrderId)}
                              title="Abrir Ordem de Serviço"
                              className="rounded bg-emerald-500/10 border border-emerald-500/30 px-2 py-1 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-500 hover:text-[#1d2d3e] transition-colors cursor-pointer"
                            >
                              OS Ativa
                            </button>
                          )}
                          <button
                            onClick={() => onPrintQuote(q)}
                            className="p-1.5 text-[#6a6d70] hover:text-amber-400 hover:bg-[#f5f6f7] rounded cursor-pointer"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                          {onPrintTechnicalQuote && (
                            <button
                              onClick={() => onPrintTechnicalQuote(q)}
                              title="Imprimir Proposta Técnica (PDF)"
                              className="p-1.5 text-[#6a6d70] hover:text-sky-400 hover:bg-[#f5f6f7] rounded transition-colors cursor-pointer"
                            >
                              <FileText className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => onEditQuote(q)}
                            className="p-1.5 text-[#6a6d70] hover:text-[#32363a] hover:bg-[#f5f6f7] rounded cursor-pointer"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Grouped by Project View */
        <div className="space-y-2">
          {quotesByProject.map(([projectTitle, projectQuotes]) => {
            const subtotal = projectQuotes.reduce((acc, q) => acc + (q.totalAmount || 0), 0);
            const approvedSubtotal = projectQuotes
              .filter((q) => q.status === 'approved' || q.status === 'converted')
              .reduce((acc, q) => acc + (q.totalAmount || 0), 0);
            const wbs = projectQuotes.find((q) => !!q.projectCode)?.projectCode;

            return (
              <div
                key={projectTitle}
                className="sap-tile rounded-lg border border-[#d9dde1] bg-white overflow-hidden shadow-sm"
              >
                {/* Project Group Header */}
                <div className="p-4 bg-black/40 border-b border-[#d9dde1] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-[#1d2d3e]">
                          {projectTitle}
                        </h3>
                        {wbs && (
                          <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800 text-cyan-400">
                            WBS: {wbs}
                          </span>
                        )}
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#f5f6f7] text-[#556b82]">
                          {projectQuotes.length} proposta{projectQuotes.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <p className="text-xs text-[#6a6d70] mt-0.5">
                        Cliente: {projectQuotes[0]?.clientName || 'Diversos'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs">
                    <div>
                      <span className="text-[#6a6d70] block text-[10px] uppercase font-bold">Total do Projeto</span>
                      <span className="font-mono font-bold text-[#1d2d3e] text-sm">
                        {formatCurrency(subtotal)}
                      </span>
                    </div>
                    <div className="border-l border-[#d9dde1] pl-4">
                      <span className="text-[#6a6d70] block text-[10px] uppercase font-bold">Aprovado</span>
                      <span className="font-mono font-bold text-emerald-400 text-sm">
                        {formatCurrency(approvedSubtotal)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Proposals in this Project */}
                <div className="divide-y divide-[#d9dde1]/60">
                  {projectQuotes.map((q) => (
                    <div
                      key={q.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#f5f6f7] transition-colors text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-amber-400">{q.id}</span>
                          <span className="font-semibold text-[#1d2d3e]">{q.title}</span>
                          {getStatusBadge(q.status)}
                        </div>
                        <div className="flex items-center gap-3 text-[#6a6d70] text-[11px]">
                          {q.contractNumber && (
                            <span className="flex items-center gap-1 text-amber-300 font-mono">
                              <FileSpreadsheet className="w-3 h-3" />
                              {q.contractNumber}
                            </span>
                          )}
                          <span>Emissão: {formatDate(q.issueDate)}</span>
                          <span>Prazo: {q.executionDays} dias</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <div className="text-right">
                          <span className="font-mono font-bold text-[#1d2d3e] text-sm">
                            {formatCurrency(q.totalAmount)}
                          </span>
                          <span className="block text-[10px] text-emerald-400">
                            Margem: {formatCurrency(q.estimatedProfit)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          {!q.convertedWorkOrderId ? (
                            <button
                              onClick={() => onConvertToWorkOrder(q.id)}
                              className="rounded bg-amber-500/10 border border-amber-500/30 px-2 py-1 text-[11px] font-semibold text-amber-400 hover:bg-amber-500 hover:text-[#1d2d3e] transition-colors cursor-pointer"
                            >
                              Gerar OS
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => q.convertedWorkOrderId && onOpenWorkOrder?.(q.convertedWorkOrderId)}
                              title="Abrir Ordem de Serviço"
                              className="rounded bg-emerald-500/10 border border-emerald-500/30 px-2 py-1 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-500 hover:text-[#1d2d3e] transition-colors cursor-pointer"
                            >
                              OS Ativa
                            </button>
                          )}
                          <button
                            onClick={() => onPrintQuote(q)}
                            className="p-1.5 text-[#6a6d70] hover:text-amber-400 hover:bg-[#f5f6f7] rounded cursor-pointer"
                          >
                            <Printer className="h-4 w-4" />
                          </button>
                          {onPrintTechnicalQuote && (
                            <button
                              onClick={() => onPrintTechnicalQuote(q)}
                              title="Imprimir Proposta Técnica (PDF)"
                              className="p-1.5 text-[#6a6d70] hover:text-sky-400 hover:bg-[#f5f6f7] rounded transition-colors cursor-pointer"
                            >
                              <FileText className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            onClick={() => onEditQuote(q)}
                            className="p-1.5 text-[#6a6d70] hover:text-[#32363a] hover:bg-[#f5f6f7] rounded cursor-pointer"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
