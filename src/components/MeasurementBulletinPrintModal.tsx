import React from 'react';
import { CompanyProfile, MeasurementBulletin } from '../types';
import { formatCurrency, formatDate, formatDateTime, formatDocument, lineAmount } from '../utils/formatters';
import { printDocument } from '../utils/printDocument';
import { Printer, X } from 'lucide-react';

interface MeasurementBulletinPrintModalProps {
  bulletin: MeasurementBulletin;
  workOrderNumber?: string;
  company: CompanyProfile;
  onClose: () => void;
}

export const MeasurementBulletinPrintModal: React.FC<MeasurementBulletinPrintModalProps> = ({
  bulletin,
  company,
  workOrderNumber,
  onClose,
}) => {
  const handlePrint = (e?: React.MouseEvent) => {
    const el = (e?.currentTarget as HTMLElement) || undefined;
    printDocument(el);
  };

  const getStatusLabel = (s?: string) => {
    switch (s) {
      case 'invoiced': return 'Faturado / Nota Fiscal Emitida';
      case 'approved': return 'Aprovado pela Fiscalização';
      case 'pending_approval': return 'Em Análise da Fiscalização';
      case 'submitted': return 'Enviado para Análise';
      case 'draft':
      default:
        return 'Rascunho de Medição';
    }
  };

  const items = Array.isArray(bulletin.items) ? bulletin.items : [];
  const subtotalPeriod =
    Number(bulletin.subtotalCurrentPeriod) ||
    items.reduce((s, it) => s + (Number(it.currentPeriodAmount) || lineAmount(it) || 0), 0) ||
    Number(bulletin.subtotal) ||
    Number(bulletin.total) ||
    0;
  const retentionAmount = Number(bulletin.retentionAmount) || 0;
  const taxRetentionAmount = Number(bulletin.taxRetentionAmount) || 0;
  const netAmount =
    Number(bulletin.netAmountToInvoice) ||
    Math.max(0, subtotalPeriod - retentionAmount - taxRetentionAmount);

  return (
    <div data-print-root className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4 backdrop-blur-xs flex justify-center items-start">
      <div className="relative my-6 w-full max-w-5xl rounded-xl border border-neutral-700 bg-neutral-900 shadow-2xl">
        {/* Controls */}
        <div className="no-print flex items-center justify-between border-b border-neutral-800 p-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold text-amber-400">{bulletin.id}</span>
            <span className="text-neutral-400 text-xs">
              · Boletim de Medição de Serviço (Medição nº {bulletin.bulletinNumber ?? bulletin.number ?? "—"})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 rounded-lg bg-[#0070f2] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0060d1]"
            >
              <Printer className="h-4 w-4" />
              Imprimir / Salvar PDF
            </button>
            <button
              onClick={onClose}
              className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Paper Canvas */}
        <div className="print-page bg-white text-[#1d2d3e] p-4 sm:p-5 text-[11px] leading-snug shadow-inner font-sans rounded-b-xl print:rounded-none">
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
                BOLETIM DE MEDIÇÃO (BM)
              </span>
              <p className="font-mono text-lg font-bold text-slate-900 mt-1">{bulletin.id}</p>
              <p className="text-[10px] text-slate-600 font-semibold">Medição nº {bulletin.bulletinNumber ?? bulletin.number ?? "—"}</p>
              <p className="text-[10px] text-slate-600">
                Período: {formatDate(bulletin.periodStart)} a {formatDate(bulletin.periodEnd)}
              </p>
            </div>
          </div>

          {/* Contractual and Identification Bar */}
          <div className="mb-5 bg-slate-50 p-4 rounded border border-slate-200 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="font-semibold text-slate-900 uppercase text-[10px] tracking-wider mb-0.5">Cliente / Contratante</p>
                <p className="font-bold text-sm text-slate-950">{bulletin.clientName}</p>
                <p className="text-slate-700 mt-0.5">Ordem de Serviço: <strong className="font-mono text-slate-900">{
                  (() => {
                    const pick = (v?: string | null) => {
                      const s = (v || '').trim();
                      if (!s || /^os[_-]/i.test(s)) return '';
                      return s;
                    };
                    return (
                      pick((bulletin as any).workOrderNumber) ||
                      pick(workOrderNumber) ||
                      pick(bulletin.workOrderId) ||
                      (bulletin as any).workOrderNumber ||
                      workOrderNumber ||
                      bulletin.workOrderId ||
                      '—'
                    );
                  })()
                }</strong></p>
                <p className="text-slate-600 text-[11px] truncate">{bulletin.workOrderTitle}</p>
              </div>
              <div>
                <p className="font-semibold text-slate-900 uppercase text-[10px] tracking-wider mb-0.5">Dados do Contrato & Medição</p>
                <p className="text-slate-700">Contrato Ref: <strong>{bulletin.contractRef || 'Conforme OS'}</strong></p>
                <p className="text-slate-700">Objeto: <strong>{bulletin.title}</strong></p>
                <p className="text-slate-700">Situação: <strong className="text-slate-900">{getStatusLabel(bulletin.status)}</strong></p>
              </div>
            </div>
          </div>

          {/* Measurement Items Table */}
          <div className="mb-6">
            <h3 className="text-[10px] font-bold text-[#0070f2] uppercase tracking-wide border-b border-[#d5dadd] pb-0.5 mb-1">
              Quadro Demonstrativo de Avanço Físico e Financeiro
            </h3>
            <table className="w-full text-left text-xs border border-slate-200">
              <thead className="bg-[#eff1f2] text-[#556b82] font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-0 px-1 text-center w-12">Item</th>
                  <th className="py-0 px-1.5">Discriminação dos Serviços</th>
                  <th className="py-0 px-1 text-center w-14">Unid</th>
                  <th className="py-0 px-1 text-right w-20">Preço Unit.</th>
                  <th className="py-0 px-1 text-center w-16">Qtd Contrat.</th>
                  <th className="py-0 px-1 text-center w-16">Acum. Ant.</th>
                  <th className="py-0 px-1 text-center w-16">Medição Per.</th>
                  <th className="py-0 px-1 text-center w-16">Acum. Atual</th>
                  <th className="py-0 px-1 text-center w-14">% Avanço</th>
                  <th className="py-0 px-1.5 text-right w-28">Valor Medido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((it, idx) => (
                  <tr key={it.id || idx}>
                    <td className="py-0 px-1 text-center font-mono text-slate-500">{it.itemNumber}</td>
                    <td className="py-0 px-1.5 font-medium text-slate-900">{it.description}</td>
                    <td className="py-0 px-1 text-center text-slate-600">{it.unit}</td>
                    <td className="py-0 px-1 text-right font-mono tabular-nums">{formatCurrency(it.unitPrice)}</td>
                    <td className="py-0 px-1 text-center font-mono">{it.contractQuantity}</td>
                    <td className="py-0 px-1 text-center font-mono text-slate-500">{it.previousAccumulatedQty}</td>
                    <td className="py-0 px-1 text-center font-mono font-bold text-slate-900">{it.currentPeriodQty}</td>
                    <td className="py-0 px-1 text-center font-mono font-semibold text-slate-800">{it.totalAccumulatedQty}</td>
                    <td className="py-0 px-1 text-center font-mono font-bold text-emerald-700">{Number(it.progressPercent || 0).toFixed(1)}%</td>
                    <td className="py-0 px-1.5 text-right font-mono font-bold text-slate-950 tabular-nums">
                      {formatCurrency(Number(it.currentPeriodAmount) || lineAmount(it) || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals & Retentions Summary */}
          <div className="flex justify-end mb-1 print-totals">
            <div className="w-88 border border-slate-300 rounded px-2 py-0 bg-slate-50 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Medido no Período:</span>
                <span className="font-mono font-bold tabular-nums text-slate-900">
                  {formatCurrency(subtotalPeriod)}
                </span>
              </div>
              {retentionAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>(-) Retenção Técnica Contratual ({bulletin.retentionPercent}%):</span>
                  <span className="font-mono text-red-700 tabular-nums">-{formatCurrency(retentionAmount)}</span>
                </div>
              )}
              {taxRetentionAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>(-) Retenção Tributos / ISS ({bulletin.taxRetentionPercent}%):</span>
                  <span className="font-mono text-red-700 tabular-nums">-{formatCurrency(taxRetentionAmount)}</span>
                </div>
              )}
              <div className="border-t border-slate-300 pt-0 mt-0 flex justify-between items-baseline font-bold text-slate-950 text-sm">
                <span>Valor Líquido Liberado para NF-e:</span>
                <span className="font-mono text-base text-emerald-700">{formatCurrency(netAmount)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {bulletin.notes && (
            <div className="mb-2 p-3 bg-slate-50 rounded border border-slate-200 text-xs">
              <p className="font-bold text-slate-900 mb-1">Parecer Técnico da Fiscalização:</p>
              <p className="text-slate-700 leading-relaxed text-[11px]">{bulletin.notes}</p>
            </div>
          )}

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 border-t border-slate-300 pt-6 mt-6">
            <div className="text-center flex flex-col items-center">
              {bulletin.contractorSignature ? (
                <img src={bulletin.contractorSignature} alt="Assinatura Contratada" className="h-16 object-contain mb-1" />
              ) : (
                <div className="h-16 flex items-end justify-center w-full pb-1">
                  <div className="w-48 border-b border-slate-400"></div>
                </div>
              )}
              <p className="font-semibold text-xs text-slate-900">{company.name}</p>
              <p className="text-[10px] text-slate-500">Engenharia / Gestão da Contratada</p>
            </div>

            <div className="text-center flex flex-col items-center">
              {bulletin.fiscalApprovalSignature ? (
                <img src={bulletin.fiscalApprovalSignature} alt="Assinatura Fiscal" className="h-16 object-contain mb-1" />
              ) : (
                <div className="h-16 flex items-end justify-center w-full pb-1">
                  <div className="w-48 border-b border-slate-400"></div>
                </div>
              )}
              <p className="font-semibold text-xs text-slate-900">
                {bulletin.fiscalInspectorName || 'Fiscalização do Contrato'} {bulletin.fiscalInspectorRole ? `(${bulletin.fiscalInspectorRole})` : ''}
              </p>
              <p className="text-[10px] text-slate-500">Solicitante / Fiscal do Cliente · {bulletin.clientName}</p>
            </div>
          </div>

          <div className="mt-8 text-center text-[10px] text-[#758ca4] border-t border-slate-100 pt-2">
            Boletim de Medição emitido via AutoGestão Serviços · {formatDateTime(new Date().toISOString())}
          </div>
        </div>
      </div>
    </div>
  );
};
