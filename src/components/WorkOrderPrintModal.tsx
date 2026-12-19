import React from 'react';
import { CompanyProfile, WorkOrder } from '../types';
import { formatCurrency, formatDate, formatDateTime, formatDocument, lineAmount } from '../utils/formatters';
import { printDocument } from '../utils/printDocument';
import { Printer, X, CheckSquare, Square } from 'lucide-react';

interface WorkOrderPrintModalProps {
  order: WorkOrder;
  company: CompanyProfile;
  onClose: () => void;
  /** Nº legível da proposta/orçamento vinculada (quando houver) */
  quoteNumber?: string;
}

export const WorkOrderPrintModal: React.FC<WorkOrderPrintModalProps> = ({
  order,
  company,
  onClose,
  quoteNumber,
}) => {
  // Preferir número legível da OS; id interno só como fallback
  const osNumber =
    (order.number && String(order.number).trim()) ||
    (order.id && !String(order.id).startsWith('os_') ? String(order.id) : '') ||
    order.id;

  const linkedQuote =
    quoteNumber ||
    (order as any).quoteNumber ||
    (order as any).proposalNumber ||
    '';

  const handlePrint = (e?: React.MouseEvent) => {
    const el = (e?.currentTarget as HTMLElement) || undefined;
    printDocument(el);
  };

  const getStatusLabel = (s: string) => {
    switch (s) {
      case 'pending': return 'Pendente / Aberta';
      case 'in_progress': return 'Em Execução';
      case 'waiting_materials': return 'Aguardando Insumos';
      case 'completed': return 'Concluída';
      case 'cancelled': return 'Cancelada';
      default: return s;
    }
  };

  const getPriorityLabel = (p: string) => {
    switch (p) {
      case 'urgent': return 'URGENTE';
      case 'high': return 'Alta';
      case 'medium': return 'Normal';
      case 'low': return 'Baixa';
      default: return p;
    }
  };

  return (
    <div data-print-root className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4 backdrop-blur-xs flex justify-center items-start">
      <div className="relative my-6 w-full max-w-4xl rounded-xl border border-neutral-700 bg-neutral-900 shadow-2xl">
        {/* Modal Controls (Hidden in print) */}
        <div className="no-print flex items-center justify-between border-b border-neutral-800 p-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold text-amber-400">{osNumber}</span>
            <span className="text-neutral-400 text-xs">· Visualização para Impressão / Salvar em PDF</span>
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

        {/* Printable Paper Canvas (White A4 representation) */}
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
                ORDEM DE SERVIÇO
              </span>
              <p className="font-mono text-lg font-bold text-slate-900 mt-1">{osNumber}</p>
              <p className="text-[10px] text-slate-600">Emissão: {formatDate((order as any).createdAt || order.startDate)}</p>
              <p className="text-[10px] text-slate-600">Status: <strong className="text-slate-800">{getStatusLabel(order.status)}</strong></p>
            </div>
          </div>

          {/* Client & Work Info */}
          <div className="grid grid-cols-2 gap-6 mb-6 bg-[#f5f6f7] p-2 rounded border border-[#d5dadd] text-xs">
            <div>
              <p className="font-semibold text-slate-900 uppercase text-[10px] tracking-wider mb-1">Dados do Cliente / Solicitante</p>
              <p className="font-bold text-sm text-slate-950">{order.clientName}</p>
              {order.clientDocument && <p className="text-slate-700">CPF/CNPJ: {formatDocument(order.clientDocument)}</p>}
              {order.clientPhone && <p className="text-slate-700">Contato: {order.clientPhone}</p>}
              <p className="text-slate-700 mt-1">Local da Execução: <strong>{order.location}</strong></p>
            </div>
            <div>
              <p className="font-semibold text-slate-900 uppercase text-[10px] tracking-wider mb-1">Parâmetros Operacionais</p>
              <p className="text-slate-700">Responsável Técnico: <strong>{order.technician}</strong></p>
              <p className="text-slate-700">Prioridade: <strong>{getPriorityLabel(order.priority)}</strong></p>
              <p className="text-slate-700">Início Previsto: {formatDate(order.startDate)}</p>
              <p className="text-slate-700">Previsão Conclusão: {formatDate(order.expectedEndDate)}</p>
              {order.completionDate && <p className="text-emerald-700 font-semibold">Conclusão Efetiva: {formatDate(order.completionDate)}</p>}
            </div>
          </div>

          {/* Title & Scope */}
          <div className="mb-6">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide border-b border-slate-300 pb-1 mb-2">
              Objeto da Ordem de Serviço
            </h3>
            {linkedQuote && (
              <p className="text-xs text-slate-600 mb-1">
                Proposta / Orçamento nº: <strong className="font-mono text-slate-900">{linkedQuote}</strong>
              </p>
            )}
            <p className="text-sm font-semibold text-slate-800">{order.title}</p>
            {order.serviceNotes && (
              <p className="text-xs text-slate-600 mt-1.5 whitespace-pre-line bg-slate-50 p-3 rounded border border-slate-200">
                {order.serviceNotes}
              </p>
            )}
          </div>

          {/* Services Items Table */}
          {(order.items?.length ?? 0) > 0 && (
            <div className="mb-6">
              <h3 className="text-[10px] font-bold text-[#0070f2] uppercase tracking-wide border-b border-[#d5dadd] pb-0.5 mb-1">
                Mão de Obra e Serviços Executados
              </h3>
              <table className="w-full text-left text-xs border border-slate-200">
                <thead className="bg-[#eff1f2] text-[#556b82] font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-0 px-1 text-center w-10">Item</th>
                    <th className="py-0 px-1.5">Descrição</th>
                    <th className="py-0 px-1 text-center w-14">Comp.</th>
                    <th className="py-0 px-1 text-center w-14">Ø/Alt.</th>
                    <th className="py-0 px-1 text-center w-12">Fator</th>
                    <th className="py-0 px-1 text-center w-14">Qtd</th>
                    <th className="py-0 px-1 text-center w-16">Qtd Total</th>
                    <th className="py-0 px-1 text-center w-12">Unid</th>
                    <th className="py-0 px-1 text-right w-24">Unit.</th>
                    <th className="py-0 px-1 text-right w-24">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(order.items || []).map((it: any, idx: number) => {
                    const launches = it.launchAssets || [];
                    const parentTotal = Number(it.total) || launches.reduce((s: number, la: any) => s + (Number(la.total) || 0), 0);
                    return (
                      <React.Fragment key={it.id || idx}>
                        <tr>
                          <td className="py-0 px-1 text-center font-mono text-[10px] font-bold text-slate-800 align-top">{idx + 1}</td>
                          <td className="py-0 px-1.5 text-slate-800 align-top">
                            <div className="leading-tight">
                              {(it.equipmentTag || it.equipmentName) ? (
                                <div className="font-semibold text-[9pt] text-slate-900">
                                  {[it.equipmentTag, it.equipmentName].filter(Boolean).join(' — ')}
                                </div>
                              ) : null}
                              <div className="text-[8.5pt] text-slate-800">
                                <span className="font-medium">{it.description || '—'}</span>
                                {(it.clientPriceCode || it.code) ? (
                                  <span className="font-mono text-[7.5pt] text-slate-500 ml-1">Cód. {it.clientPriceCode || it.code}</span>
                                ) : null}
                              </div>
                            </div>
                          </td>
                          <td className="py-0 px-1 text-center text-slate-400">—</td>
                          <td className="py-0 px-1 text-center text-slate-400">—</td>
                          <td className="py-0 px-1 text-center text-slate-400">—</td>
                          <td className="py-0 px-1 text-center text-slate-400">—</td>
                          <td className="py-0 px-1 text-center font-semibold tabular-nums text-slate-900">
                            {(
                              Number(it.totalQuantity) ||
                              launches.reduce((s: number, la: any) => s + (Number(la.totalQuantity) || 0), 0)
                            ).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}
                          </td>
                          <td className="py-0 px-1 text-center text-slate-500">{it.unit || '—'}</td>
                          <td className="py-0 px-1 text-right text-slate-400">—</td>
                          <td className="py-0 px-1 text-right font-semibold tabular-nums">{formatCurrency(parentTotal)}</td>
                        </tr>
                        {launches.map((la: any, j: number) => {
                          const L = Number(la.length);
                          const H = Number(la.heightDiameter);
                          const Q = Number(la.quantity) || 0;
                          const F = Number(la.criterionFactor);
                          const f = Number.isFinite(F) && F > 0 ? F : 1;
                          let qtyTotal = Number(la.totalQuantity);
                          if (!Number.isFinite(qtyTotal)) {
                            if (Number.isFinite(L) && L > 0 && Number.isFinite(H) && H > 0) qtyTotal = L * H * Q * f;
                            else if (Number.isFinite(L) && L > 0) qtyTotal = L * Q * f;
                            else if (Number.isFinite(H) && H > 0) qtyTotal = H * Q * f;
                            else qtyTotal = Q * f;
                          }
                          return (
                            <tr key={la.id || `${idx}_${j}`}>
                              <td className="py-0 px-1 text-center text-slate-400" />
                              <td className="py-0 px-1.5 text-slate-700">
                                <span className="text-[7.5pt]">
                                  └ {la.assetType === 'labor' ? 'MO' : la.assetType === 'item' ? 'Item' : 'Equip.'}:{' '}
                                  <span className="font-mono">{la.code}</span>
                                  {la.name ? <> — {la.name}</> : null}
                                </span>
                              </td>
                              <td className="py-0 px-1 text-center tabular-nums text-slate-600">{Number.isFinite(L) && L > 0 ? L : '—'}</td>
                              <td className="py-0 px-1 text-center tabular-nums text-slate-600">{Number.isFinite(H) && H > 0 ? H : '—'}</td>
                              <td className="py-0 px-1 text-center tabular-nums text-slate-600">{Number.isFinite(F) && F > 0 ? F : '1'}</td>
                              <td className="py-0 px-1 text-center tabular-nums">{Q || '—'}</td>
                              <td className="py-0 px-1 text-center font-semibold tabular-nums text-slate-900">{Number(qtyTotal || 0).toLocaleString('pt-BR', { maximumFractionDigits: 4 })}</td>
                              <td className="py-0 px-1 text-center text-slate-500">{la.unit || it.unit || '—'}</td>
                              <td className="py-0 px-1 text-right tabular-nums">{formatCurrency(Number(la.unitPrice) || Number(it.unitPrice) || 0)}</td>
                              <td className="py-0 px-1 text-right font-semibold tabular-nums">{formatCurrency(Number(la.total) || 0)}</td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Materials Table */}
          {order.materials && order.materials.length > 0 && (
            <div className="mb-6">
              <h3 className="text-[10px] font-bold text-[#0070f2] uppercase tracking-wide border-b border-[#d5dadd] pb-0.5 mb-1">
                Materiais e Insumos Aplicados
              </h3>
              <table className="w-full text-left text-xs border border-slate-200">
                <thead className="bg-[#eff1f2] text-[#556b82] font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-0 px-1.5">Material / Insumo</th>
                    <th className="py-0 px-1.5 text-center w-20">Qtd</th>
                    <th className="py-0 px-1.5 text-center w-16">Unid</th>
                    <th className="py-0 px-1.5 text-right w-28">Valor Unit.</th>
                    <th className="py-0 px-1.5 text-right w-28">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {order.materials.map((mat, idx) => (
                    <tr key={mat.id || idx}>
                      <td className="py-0 px-1.5 text-slate-800 leading-none">
                        <span className="font-medium text-[9pt]">{mat.description}</span>
                        {(mat.clientPriceCode || mat.code) ? (
                          <span className="font-mono text-[7.5pt] text-slate-500 ml-1">Cód. {mat.clientPriceCode || mat.code}</span>
                        ) : null}
                      </td>
                      <td className="py-0 px-1.5 text-center tabular-nums">{mat.quantity}</td>
                      <td className="py-0 px-1.5 text-center text-slate-500">{mat.unit}</td>
                      <td className="py-0 px-1.5 text-right tabular-nums">{formatCurrency(mat.unitPrice)}</td>
                      <td className="py-0 px-1.5 text-right font-semibold tabular-nums">{formatCurrency(lineAmount(mat))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Checklist */}
          {order.checklist && order.checklist.length > 0 && (
            <div className="mb-6">
              <h3 className="text-[10px] font-bold text-[#0070f2] uppercase tracking-wide border-b border-[#d5dadd] pb-0.5 mb-1">
                Checklist Operacional e Verificação Técnica
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {order.checklist.map((chk) => (
                  <div key={chk.id} className="flex items-center gap-2 p-1.5 rounded bg-slate-50 border border-slate-100">
                    {chk.completed ? (
                      <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 text-[#758ca4] shrink-0" />
                    )}
                    <span className={chk.completed ? 'text-slate-800 font-medium' : 'text-slate-500'}>
                      {chk.task}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Total Box */}
          <div className="flex justify-end mb-1 print-totals">
            <div className="w-64 border border-slate-300 rounded px-2 py-0 bg-slate-50 text-right leading-tight">
              <span className="text-xs text-slate-600 uppercase font-semibold">Valor Total da OS:</span>
              <p className="text-sm font-bold font-mono text-[#0070f2] mt-0 leading-tight">{formatCurrency(
                (Number(order.totalPrice) > 0
                  ? Number(order.totalPrice)
                  : (order.items || []).reduce((s, it) => s + lineAmount(it), 0)
                    + (order.materials || []).reduce((s, it) => s + lineAmount(it), 0))
              )}</p>
            </div>
          </div>

          {/* Warranty Terms */}
          <div className="mb-8 border-t border-slate-200 pt-4 text-[11px] text-slate-600 leading-relaxed">
            <p className="font-semibold text-slate-900 mb-1">Termos e Garantia:</p>
            <p>{company.defaultTerms}</p>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 border-t border-slate-300 pt-6 mt-6">
            <div className="text-center flex flex-col items-center">
              {order.technicianSignature ? (
                <img src={order.technicianSignature} alt="Assinatura Técnico" className="h-16 object-contain mb-1" />
              ) : (
                <div className="h-16 flex items-end justify-center w-full pb-1">
                  <div className="w-48 border-b border-slate-400"></div>
                </div>
              )}
              <p className="font-semibold text-xs text-slate-900">{order.technician}</p>
              <p className="text-[10px] text-slate-500">Responsável Técnico / Execução</p>
            </div>

            <div className="text-center flex flex-col items-center">
              {order.clientSignature ? (
                <img src={order.clientSignature} alt="Assinatura Cliente" className="h-16 object-contain mb-1" />
              ) : (
                <div className="h-16 flex items-end justify-center w-full pb-1">
                  <div className="w-48 border-b border-slate-400"></div>
                </div>
              )}
              <p className="font-semibold text-xs text-slate-900">
                {order.requesterName ? `${order.requesterName} (${order.requesterRole || 'Supervisor'})` : order.clientName}
              </p>
              <p className="text-[10px] text-slate-500">
                {order.requesterName ? `Solicitante / Fiscal do Cliente · ${order.clientName}` : 'Aceite e Recebimento dos Serviços'}
              </p>
            </div>
          </div>

          <div className="mt-8 text-center text-[10px] text-[#758ca4] border-t border-slate-100 pt-2">
            Documento gerado via AutoGestão Serviços · {formatDateTime(new Date().toISOString())}
          </div>
        </div>
      </div>
    </div>
  );
};
