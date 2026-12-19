import React from 'react';
import { CompanyProfile } from '../types';
import { formatCurrency, formatDate, formatDocument } from '../utils/formatters';
import { printDocument } from '../utils/printDocument';
import { Printer, X } from 'lucide-react';

interface Props {
  rows: any[];
  filters?: any;
  company: CompanyProfile;
  onClose: () => void;
}

const PAY_LABEL: Record<string, string> = {
  unpaid: 'Não faturado',
  partial: 'Parcial',
  paid: 'Pago',
  invoiced: 'Faturado',
};

const PIPELINE_LABEL: Record<string, string> = {
  draft: 'Rascunho',
  sent: 'Enviada',
  approved: 'Aprovado (OS)',
  in_progress: 'Em andamento',
  invoiced: 'Faturado (BM)',
  converted: 'Aprovado (OS)',
  rejected: 'Rejeitada',
  expired: 'Expirada',
};

export const ManagerialReportPrintModal: React.FC<Props> = ({ rows, filters, company, onClose }) => {
  const list = Array.isArray(rows) ? rows : [];
  const hideClient = !!(filters?.clientId && filters.clientId !== 'all');
  const hideContract = !!(filters?.contractNumber && filters.contractNumber !== 'all');
  const hideRequester = !!(filters?.requester && filters.requester !== 'all');
  const hideStatus = !!(filters?.executionStatus && filters.executionStatus !== 'all');
  const hidePayment = !!(filters?.paymentStatus && filters.paymentStatus !== 'all');
  const colCount =
    1 +
    (hideClient ? 0 : 1) +
    (hideContract ? 0 : 1) +
    (hideRequester ? 0 : 1) +
    (hideStatus ? 0 : 1) +
    1 +
    1 +
    (hidePayment ? 0 : 1) +
    1;
  const total = list.reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const period =
    filters?.dateFrom || filters?.dateTo
      ? `${filters?.dateFrom ? formatDate(filters.dateFrom) : '…'} a ${filters?.dateTo ? formatDate(filters.dateTo) : '…'}`
      : 'Todo o período';

  const handlePrint = (e?: React.MouseEvent) => {
    const el = (e?.currentTarget as HTMLElement) || undefined;
    printDocument(el);
  };

  return (
    <div data-print-root className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-3 backdrop-blur-xs flex justify-center items-start">
      <div className="relative my-4 w-full max-w-5xl rounded-xl border border-neutral-700 bg-neutral-900 shadow-2xl">
        <div className="no-print flex items-center justify-between border-b border-neutral-800 p-3">
          <div className="min-w-0">
            <span className="text-sm font-semibold text-amber-400">Relatório Gerencial</span>
            <span className="text-neutral-400 text-xs ml-2">
              {list.length} registro{list.length !== 1 ? 's' : ''} · {period}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-2 rounded-lg bg-[#0070f2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0060d1]"
            >
              <Printer className="h-4 w-4" />
              Imprimir / Salvar PDF
            </button>
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="print-page bg-white text-[#1d2d3e] p-4 sm:p-5 text-[11px] leading-snug shadow-inner font-sans rounded-b-xl">
          {/* Cabeçalho — padrão Proposta Comercial */}
          <div className="print-header flex justify-between items-start gap-4 border-b-2 border-slate-800 pb-2 mb-3">
            <div className="flex items-start gap-3 min-w-0">
              {company?.logoUrl ? (
                <img src={company?.logoUrl || ''} alt="" className="h-14 max-w-[130px] object-contain" />
              ) : null}
              <div>
                <h1 className="text-base font-bold text-slate-900">{company?.legalName || company?.name || ''}</h1>
                <p className="text-[10px] text-slate-600">CNPJ: {formatDocument(company?.document || '')}</p>
                {(company?.address || company?.city) && (
                  <p className="text-[10px] text-slate-600">
                    {[company?.address, company?.city, company?.state].filter(Boolean).join(' — ')}
                  </p>
                )}
                <p className="text-[10px] text-slate-600">
                  {[company?.phone, company?.email].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-block bg-slate-900 text-white font-mono text-xs font-bold px-3 py-1 rounded">
                RELATÓRIO GERENCIAL
              </span>
              <p className="text-[10px] text-slate-600 mt-1">Orçamentos / Propostas</p>
              <p className="text-[10px] text-slate-600">Período: {period}</p>
              {filters?.clientName && (
                <p className="text-[10px] text-slate-600">Cliente: {filters.clientName}</p>
              )}
              {filters?.contractNumber && filters.contractNumber !== 'all' && (
                <p className="text-[10px] text-slate-600">Contrato: {filters.contractNumber}</p>
              )}
              {filters?.executionStatus && filters.executionStatus !== 'all' && (
                <p className="text-[10px] text-slate-600">
                  Status: {PIPELINE_LABEL[filters.executionStatus] || filters.executionStatus}
                </p>
              )}
            </div>
          </div>

          <table className="w-full border-collapse print-dense">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-1.5 py-0.5 text-left">Nº</th>
                {!hideClient && (
                  <th className="border border-slate-300 px-1.5 py-0.5 text-left">Cliente</th>
                )}
                {!hideContract && (
                  <th className="border border-slate-300 px-1.5 py-0.5 text-left">Contrato</th>
                )}
                {!hideRequester && (
                  <th className="border border-slate-300 px-1.5 py-0.5 text-left">Solicitante</th>
                )}
                {!hideStatus && (
                  <th className="border border-slate-300 px-1.5 py-0.5 text-left">Status</th>
                )}
                <th className="border border-slate-300 px-1.5 py-0.5 text-center">Avanço %</th>
                <th className="border border-slate-300 px-1.5 py-0.5 text-left">OC</th>
                {!hidePayment && (
                  <th className="border border-slate-300 px-1.5 py-0.5 text-left">Pagamento</th>
                )}
                <th className="border border-slate-300 px-1.5 py-0.5 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {list.length === 0 ? (
                <tr>
                  <td colSpan={colCount} className="border border-slate-300 p-3 text-center text-slate-500">
                    Nenhum registro para os filtros selecionados
                  </td>
                </tr>
              ) : (
                list.map((r: any) => (
                  <tr key={r.id}>
                    <td className="border border-slate-300 px-1.5 py-0.5 font-mono">{r.number || r.id}</td>
                    {!hideClient && (
                      <td className="border border-slate-300 px-1.5 py-0.5">{r.clientName || '—'}</td>
                    )}
                    {!hideContract && (
                      <td className="border border-slate-300 px-1.5 py-0.5 font-mono">{r.contractNumber || '—'}</td>
                    )}
                    {!hideRequester && (
                      <td className="border border-slate-300 px-1.5 py-0.5">{r.requesterName || '—'}</td>
                    )}
                    {!hideStatus && (
                      <td className="border border-slate-300 px-1.5 py-0.5">
                        {PIPELINE_LABEL[r.pipelineStatus] || r.pipelineStatus || '—'}
                      </td>
                    )}
                    <td className="border border-slate-300 px-1.5 py-0.5 text-center font-mono">
                      {(Number(r.physicalProgress) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%
                    </td>
                    <td className="border border-slate-300 px-1.5 py-0.5 font-mono">{r.purchaseOrderNumber || '—'}</td>
                    {!hidePayment && (
                      <td className="border border-slate-300 px-1.5 py-0.5">
                        {PAY_LABEL[r.paymentStatus] || r.paymentStatus || '—'}
                      </td>
                    )}
                    <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono">
                      {formatCurrency(Number(r.amount) || 0)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 font-bold">
                <td colSpan={Math.max(1, colCount - 1)} className="border border-slate-300 px-1.5 py-0.5 text-right">
                  Total ({list.length} registros)
                </td>
                <td className="border border-slate-300 px-1.5 py-0.5 text-right font-mono">
                  {formatCurrency(total)}
                </td>
              </tr>
            </tfoot>
          </table>

          <div className="grid grid-cols-2 gap-10 mt-8 text-[11px]">
            <div className="text-center">
              <div className="h-12 border-b border-slate-400 mb-1" />
              <p className="font-semibold">Elaborado por</p>
              <p className="text-slate-600 text-[10px]">{company.name}</p>
            </div>
            <div className="text-center">
              <div className="h-12 border-b border-slate-400 mb-1" />
              <p className="font-semibold">Visto / Aprovação</p>
              <p className="text-slate-600 text-[10px]">Data: ____/____/________</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
