import React from 'react';
import { CompanyProfile, MeasurementBulletin } from '../types';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatDocument,
  lineAmount,
  resolveWorkOrderNumber,
} from '../utils/formatters';
import { printDocument } from '../utils/printDocument';
import { Printer, X } from 'lucide-react';

interface MeasurementBulletinPrintModalProps {
  bulletin: MeasurementBulletin;
  workOrderNumber?: string;
  workOrders?: Array<{ id?: string; number?: string }>;
  company: CompanyProfile;
  onClose: () => void;
}

export const MeasurementBulletinPrintModal: React.FC<MeasurementBulletinPrintModalProps> = ({
  bulletin,
  company,
  workOrderNumber,
  workOrders = [],
  onClose,
}) => {
  const handlePrint = (e?: React.MouseEvent) => {
    const el = (e?.currentTarget as HTMLElement) || undefined;
    printDocument(el);
  };

  const getStatusLabel = (s?: string) => {
    switch (s) {
      case 'invoiced':
        return 'Faturado / NF Liberada';
      case 'approved':
        return 'Aprovado pela Fiscalização';
      case 'pending_approval':
        return 'Aguardando Validação Fiscal';
      case 'submitted':
        return 'Enviado para Análise';
      case 'draft':
      default:
        return 'Rascunho de Medição';
    }
  };

  const items = Array.isArray(bulletin.items) ? (bulletin.items as any[]) : [];

  const osNumber =
    resolveWorkOrderNumber({
      workOrderId: bulletin.workOrderId,
      workOrderNumber: (bulletin as any).workOrderNumber || workOrderNumber,
      workOrders,
    }) ||
    workOrderNumber ||
    '—';

  const bmDocNumber =
    String((bulletin as any).number || bulletin.id || '').trim() || '—';
  const measurementSeq =
    Number((bulletin as any).measurementSequence) ||
    Number((bulletin as any).bulletinNumber) ||
    null;

  const subtotalPeriod =
    Number(bulletin.subtotalCurrentPeriod) ||
    items.reduce(
      (s, it) => s + (Number(it.currentPeriodAmount) || lineAmount(it) || 0),
      0,
    ) ||
    Number((bulletin as any).subtotal) ||
    Number((bulletin as any).total) ||
    0;
  const retentionAmount = Number(bulletin.retentionAmount) || 0;
  const taxRetentionAmount = Number(bulletin.taxRetentionAmount) || 0;
  const netAmount =
    Number(bulletin.netAmountToInvoice) ||
    Math.max(0, subtotalPeriod - retentionAmount - taxRetentionAmount);

  return (
    <div
      data-print-root
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4 backdrop-blur-xs flex justify-center items-start"
    >
      <div className="relative my-6 w-full max-w-5xl rounded-xl border border-neutral-700 bg-neutral-900 shadow-2xl">
        {/* Controls */}
        <div className="no-print flex items-center justify-between border-b border-neutral-800 p-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-sm font-semibold text-amber-400 truncate">
              {bmDocNumber}
            </span>
            <span className="text-neutral-400 text-xs truncate">
              · Boletim de Medição
              {measurementSeq ? ` · Medição nº ${measurementSeq}` : ''}
              {osNumber && osNumber !== '—' ? ` · OS ${osNumber}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-amber-400"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimir
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-neutral-700 p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-white"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable page — alinhado à visualização do formulário */}
        <div className="print-page bg-white text-slate-900 p-6 sm:p-8 rounded-b-xl">
          {/* Cabeçalho */}
          <div className="print-header flex justify-between items-start gap-4 border-b-2 border-slate-800 pb-2 mb-3">
            <div className="flex items-start gap-3 min-w-0">
              {company?.logoUrl ? (
                <img
                  src={company.logoUrl}
                  alt=""
                  className="h-14 max-w-[130px] object-contain"
                />
              ) : null}
              <div>
                <h1 className="text-base font-bold text-slate-900">
                  {company?.legalName || company?.name || ''}
                </h1>
                <p className="text-[10px] text-slate-600">
                  CNPJ: {formatDocument(company?.document || '')}
                </p>
                {(company?.address || company?.city) && (
                  <p className="text-[10px] text-slate-600">
                    {[company?.address, company?.city, company?.state]
                      .filter(Boolean)
                      .join(' — ')}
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
              <p className="font-mono text-lg font-bold text-slate-900 mt-1">{bmDocNumber}</p>
              {measurementSeq != null && (
                <p className="text-[10px] text-slate-600 font-semibold">
                  Medição nº {measurementSeq}
                  {(bulletin as any).measurementSequence
                    ? ` (sequência ${(bulletin as any).measurementSequence})`
                    : ''}
                </p>
              )}
              <p className="text-[10px] text-slate-600">
                Período: {formatDate(bulletin.periodStart)} a {formatDate(bulletin.periodEnd)}
              </p>
            </div>
          </div>

          {/* Identificação — mesmos dados da tela */}
          <div className="mb-4 bg-slate-50 p-4 rounded border border-slate-200 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="font-semibold text-slate-900 uppercase text-[10px] tracking-wider mb-0.5">
                  Cliente / Contratante
                </p>
                <p className="font-bold text-sm text-slate-950">{bulletin.clientName || '—'}</p>
                <p className="text-slate-700 mt-0.5">
                  Ordem de Serviço:{' '}
                  <strong className="font-mono text-slate-900">{osNumber}</strong>
                </p>
                {(bulletin as any).workOrderTitle && (
                  <p className="text-slate-600 text-[11px] truncate mt-0.5">
                    {(bulletin as any).workOrderTitle}
                  </p>
                )}
              </div>
              <div>
                <p className="font-semibold text-slate-900 uppercase text-[10px] tracking-wider mb-0.5">
                  Dados do Contrato &amp; Medição
                </p>
                <p className="text-slate-700">
                  Contrato Ref:{' '}
                  <strong>{(bulletin as any).contractRef || 'Conforme OS'}</strong>
                </p>
                <p className="text-slate-700">
                  Objeto: <strong>{bulletin.title || '—'}</strong>
                </p>
                <p className="text-slate-700">
                  Situação:{' '}
                  <strong className="text-slate-900">{getStatusLabel(bulletin.status)}</strong>
                </p>
              </div>
            </div>
          </div>

          {/* Planilha — mesmos rótulos da visualização/edição */}
          <div className="mb-4">
            <h3 className="text-[10px] font-bold text-[#0070f2] uppercase tracking-wide border-b border-[#d5dadd] pb-0.5 mb-1">
              Planilha de Medição de Avanço Físico-Financeiro
            </h3>
            <table className="bm-print-table w-full text-left text-[11px] border border-slate-300 border-collapse">
              <thead className="bg-[#eff1f2] text-[#556b82] font-semibold">
                <tr>
                  <th className="py-1.5 px-1.5 text-center border border-slate-300 w-12">Item</th>
                  <th className="py-1.5 px-1.5 border border-slate-300">
                    Descrição do Serviço Contratado
                  </th>
                  <th className="py-1.5 px-1 text-center border border-slate-300 w-12">Unid</th>
                  <th className="py-1.5 px-1 text-right border border-slate-300 w-20">Preço Unit.</th>
                  <th className="py-1.5 px-1 text-center border border-slate-300 w-16">Qtd Contrat.</th>
                  <th className="py-1.5 px-1 text-center border border-slate-300 w-16">Acum. Ant.</th>
                  <th className="py-1.5 px-1 text-center border border-slate-300 w-16">Medição Per.</th>
                  <th className="py-1.5 px-1 text-center border border-slate-300 w-16">Acum. Atual</th>
                  <th className="py-1.5 px-1 text-center border border-slate-300 w-14">% Avanço</th>
                  <th className="py-1.5 px-1.5 text-right border border-slate-300 w-24">Valor Período</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="py-3 px-2 text-center text-slate-500 border border-slate-300"
                    >
                      Nenhum item de medição
                    </td>
                  </tr>
                ) : (
                  items.map((it, idx) => {
                    const progress = Number(it.progressPercent || 0);
                    const periodAmt =
                      Number(it.currentPeriodAmount) || lineAmount(it) || 0;
                    return (
                      <tr key={it.id || idx} className="align-top">
                        <td className="py-1 px-1.5 text-center font-mono text-slate-600 border border-slate-300">
                          {it.itemNumber || `${idx + 1}`}
                        </td>
                        <td className="py-1 px-1.5 font-medium text-slate-900 border border-slate-300">
                          {it.description || '—'}
                        </td>
                        <td className="py-1 px-1 text-center text-slate-600 border border-slate-300">
                          {it.unit || '—'}
                        </td>
                        <td className="py-1 px-1 text-right font-mono tabular-nums border border-slate-300">
                          {formatCurrency(it.unitPrice)}
                        </td>
                        <td className="py-1 px-1 text-center font-mono border border-slate-300">
                          {it.contractQuantity ?? '—'}
                        </td>
                        <td className="py-1 px-1 text-center font-mono text-slate-500 border border-slate-300">
                          {it.previousAccumulatedQty ?? 0}
                        </td>
                        <td className="py-1 px-1 text-center font-mono font-bold text-slate-900 border border-slate-300">
                          {it.currentPeriodQty ?? 0}
                        </td>
                        <td className="py-1 px-1 text-center font-mono font-semibold border border-slate-300">
                          {it.totalAccumulatedQty ?? 0}
                        </td>
                        <td className="py-1 px-1 text-center font-mono font-bold text-emerald-700 border border-slate-300">
                          {progress.toFixed(1)}%
                        </td>
                        <td className="py-1 px-1.5 text-right font-mono font-bold text-slate-900 border border-slate-300">
                          {formatCurrency(periodAmt)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Totais */}
          <div className="flex justify-end mb-3 print-totals">
            <div className="w-80 border border-slate-300 rounded px-3 py-2 bg-slate-50 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Medido no Período:</span>
                <span className="font-mono font-bold tabular-nums text-slate-900">
                  {formatCurrency(subtotalPeriod)}
                </span>
              </div>
              {retentionAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>
                    (-) Retenção Técnica Contratual ({bulletin.retentionPercent ?? 0}%):
                  </span>
                  <span className="font-mono text-red-700 tabular-nums">
                    -{formatCurrency(retentionAmount)}
                  </span>
                </div>
              )}
              {taxRetentionAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>
                    (-) Retenção Tributos / ISS ({bulletin.taxRetentionPercent ?? 0}%):
                  </span>
                  <span className="font-mono text-red-700 tabular-nums">
                    -{formatCurrency(taxRetentionAmount)}
                  </span>
                </div>
              )}
              <div className="border-t border-slate-300 pt-1.5 mt-1 flex justify-between items-baseline font-bold text-slate-950 text-sm">
                <span>Valor Líquido Liberado para NF-e:</span>
                <span className="font-mono text-base text-emerald-700">
                  {formatCurrency(netAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Observações */}
          {bulletin.notes && (
            <div className="mb-3 p-3 bg-slate-50 rounded border border-slate-200 text-xs">
              <p className="font-bold text-slate-900 mb-1">Observações / Parecer:</p>
              <p className="text-slate-700 leading-relaxed text-[11px] whitespace-pre-wrap">
                {bulletin.notes}
              </p>
            </div>
          )}

          {/* Assinaturas */}
          <div className="grid grid-cols-2 gap-8 border-t border-slate-300 pt-6 mt-4">
            <div className="text-center flex flex-col items-center">
              {(bulletin as any).contractorSignature ? (
                <img
                  src={(bulletin as any).contractorSignature}
                  alt="Assinatura Contratada"
                  className="h-16 object-contain mb-1"
                />
              ) : (
                <div className="h-16 flex items-end justify-center w-full pb-1">
                  <div className="w-48 border-b border-slate-400" />
                </div>
              )}
              <p className="font-semibold text-xs text-slate-900">{company?.name || 'Contratada'}</p>
              <p className="text-[10px] text-slate-500">Engenharia / Gestão da Contratada</p>
            </div>
            <div className="text-center flex flex-col items-center">
              {(bulletin as any).fiscalApprovalSignature ? (
                <img
                  src={(bulletin as any).fiscalApprovalSignature}
                  alt="Assinatura Fiscal"
                  className="h-16 object-contain mb-1"
                />
              ) : (
                <div className="h-16 flex items-end justify-center w-full pb-1">
                  <div className="w-48 border-b border-slate-400" />
                </div>
              )}
              <p className="font-semibold text-xs text-slate-900">
                {(bulletin as any).fiscalInspectorName || 'Fiscalização do Contrato'}
                {(bulletin as any).fiscalInspectorRole
                  ? ` (${(bulletin as any).fiscalInspectorRole})`
                  : ''}
              </p>
              <p className="text-[10px] text-slate-500">
                Solicitante / Fiscal do Cliente · {bulletin.clientName || ''}
              </p>
            </div>
          </div>

          <div className="mt-6 text-center text-[10px] text-[#758ca4] border-t border-slate-100 pt-2">
            Boletim de Medição emitido via AutoGestão Serviços ·{' '}
            {formatDateTime(new Date().toISOString())}
          </div>
        </div>
      </div>
    </div>
  );
};
