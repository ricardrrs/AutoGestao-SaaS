import React from 'react';
import { CompanyProfile, Quote } from '../types';
import { formatCurrency, formatDate, formatDocument } from '../utils/formatters';
import { printDocument } from '../utils/printDocument';
import { Printer, X } from 'lucide-react';

interface Props {
  quote: Quote;
  company: CompanyProfile;
  onClose: () => void;
}

/** Hierarquia: TAG (1) → Serviço (1.1) → Detalhamento (1.1.1) */
function buildQuoteHierarchy(items: any[]) {
  type Svc = { item: any; idx: number };
  type Group = { key: string; tag: string; tagName: string; services: Svc[] };
  const groups: Group[] = [];
  const map = new Map<string, Group>();
  (items || []).forEach((item, idx) => {
    const key = String(item?.equipmentId || item?.equipmentTag || item?.tag || `_none_${idx}`);
    let g = map.get(key);
    if (!g) {
      g = {
        key,
        tag: item?.equipmentTag || item?.tag || '—',
        tagName: item?.equipmentName || '',
        services: [],
      };
      map.set(key, g);
      groups.push(g);
    } else {
      if (!g.tagName && item?.equipmentName) g.tagName = item.equipmentName;
      if ((!g.tag || g.tag === '—') && (item?.equipmentTag || item?.tag)) {
        g.tag = item.equipmentTag || item.tag;
      }
    }
    g.services.push({ item, idx });
  });
  return groups;
}

function lineTotal(it: any): number {
  if (Number(it.total) > 0) return Number(it.total);
  const q = Number(it.totalQuantity ?? it.quantity) || 0;
  const p = Number(it.unitPrice) || 0;
  return q * p;
}

export const QuotePrintModal: React.FC<Props> = ({ quote, company, onClose }) => {
  const items = ((quote as any).items as any[]) || [];
  const materials = ((quote as any).materials as any[]) || [];
  const total = Number((quote as any).totalAmount ?? (quote as any).total) || 0;
  const itemsSum = items.reduce((s, it) => s + lineTotal(it), 0);
  const matSum = materials.reduce(
    (s, m) => s + (Number(m.total) || (Number(m.quantity) || 0) * (Number(m.unitPrice) || 0)),
    0,
  );
  const grand = total || itemsSum + matSum;
  const qNumber = (quote as any).number || quote.id;

  const handlePrint = (e?: React.MouseEvent) => {
    const el = (e?.currentTarget as HTMLElement) || undefined;
    printDocument(el);
  };

  return (
    <div data-print-root className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-3 backdrop-blur-xs flex justify-center items-start">
      <div className="relative my-4 w-full max-w-5xl rounded-xl border border-neutral-700 bg-neutral-900 shadow-2xl">
        <div className="no-print flex items-center justify-between border-b border-neutral-800 p-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-sm font-semibold text-amber-400">{qNumber}</span>
            <span className="text-neutral-400 text-xs truncate">· Proposta Comercial — visualização</span>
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

        <div className="print-page bg-white text-[#1d2d3e] p-4 sm:p-5 text-[11px] leading-snug shadow-inner font-sans rounded-b-xl print:rounded-none">
          {/* Cabeçalho */}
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
                PROPOSTA COMERCIAL
              </span>
              <p className="font-mono text-lg font-bold text-slate-900 mt-1">{qNumber}</p>
              <p className="text-[10px] text-slate-600">
                Emissão: {quote.issueDate ? formatDate(String(quote.issueDate).slice(0, 10)) : '—'}
              </p>
              {(quote as any).validUntil && (
                <p className="text-[10px] text-slate-600">
                  Validade: {formatDate(String((quote as any).validUntil).slice(0, 10))}
                </p>
              )}
            </div>
          </div>

          {/* Apresentada a */}
          <h3>Apresentada a</h3>
          <div className="grid grid-cols-3 gap-2 mb-2 border border-slate-200 rounded p-2 bg-slate-50">
            <div>
              <p className="text-[9px] font-bold uppercase text-slate-500">Cliente / Contratante</p>
              <p className="font-semibold text-slate-900">{quote.clientName || '—'}</p>
              {(quote as any).clientDocument && (
                <p className="text-[10px]">CNPJ/CPF: {formatDocument(String((quote as any).clientDocument))}</p>
              )}
              {(quote as any).clientPhone && (
                <p className="text-[10px]">Tel: {(quote as any).clientPhone}</p>
              )}
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase text-slate-500">Solicitante</p>
              <p className="font-semibold text-slate-900">
                {(quote as any).requesterName || (quote as any).clientContact || '—'}
              </p>
              {(quote as any).requesterRole && (
                <p className="text-[10px]">{(quote as any).requesterRole}</p>
              )}
              {(quote as any).requesterPhone && (
                <p className="text-[10px]">Tel: {(quote as any).requesterPhone}</p>
              )}
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase text-slate-500">Prazo estimado</p>
              <p className="font-semibold text-slate-900">
                {(quote as any).executionDays != null
                  ? `${(quote as any).executionDays} dias úteis`
                  : '—'}
              </p>
              {(quote as any).location && (
                <p className="text-[10px]">Local: {(quote as any).location}</p>
              )}
            </div>
          </div>

          {/* Referência Contratual */}
          <h3>Referência Contratual</h3>
          <div className="grid grid-cols-3 gap-2 mb-2 border border-slate-200 rounded p-2 text-[10px]">
            <p>
              <span className="text-slate-500">Contrato: </span>
              <strong>{(quote as any).contractNumber || '—'}</strong>
            </p>
            <p>
              <span className="text-slate-500">Projeto: </span>
              <strong>{(quote as any).projectName || (quote as any).projectCode || '—'}</strong>
            </p>
            <p>
              <span className="text-slate-500">Pedido / OC: </span>
              <strong>{(quote as any).purchaseOrderNumber || '—'}</strong>
            </p>
          </div>

          {/* Escopo dos Serviços Propostos */}
          <h3>Escopo dos Serviços Propostos</h3>
          <div className="border border-slate-200 rounded p-2 mb-2 min-h-[2.5rem] space-y-1">
            {(quote.title || (quote as any).description) ? (
              <p className="text-[11px] font-semibold text-slate-900 whitespace-pre-wrap">
                {quote.title || (quote as any).description}
              </p>
            ) : null}
            {(quote as any).notes ? (
              <p className="text-[10px] whitespace-pre-wrap text-slate-700">
                {(quote as any).notes}
              </p>
            ) : null}
            {!quote.title && !(quote as any).description && !(quote as any).notes ? (
              <p className="text-[10px] text-slate-400">—</p>
            ) : null}
          </div>

          {/* Discriminação */}
          <h3>Discriminação dos Serviços e Mão de Obra</h3>
          <table className="w-full border-collapse text-[9.5px] print-dense mb-2">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-1 py-0.5 text-left w-8">#</th>
                <th className="border border-slate-300 px-1 py-0.5 text-left">Descrição</th>
                <th className="border border-slate-300 px-1 py-0.5 text-right w-12">Comp.</th>
                <th className="border border-slate-300 px-1 py-0.5 text-right w-12">Ø/Alt.</th>
                <th className="border border-slate-300 px-1 py-0.5 text-right w-10">Fator</th>
                <th className="border border-slate-300 px-1 py-0.5 text-right w-10">Qtd.</th>
                <th className="border border-slate-300 px-1 py-0.5 text-right w-12">Qtd. Total</th>
                <th className="border border-slate-300 px-1 py-0.5 text-center w-10">Unid.</th>
                <th className="border border-slate-300 px-1 py-0.5 text-right w-16">Unit.</th>
                <th className="border border-slate-300 px-1 py-0.5 text-right w-16">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={10} className="border border-slate-300 p-2 text-center text-slate-500">
                    Sem itens de serviço
                  </td>
                </tr>
              ) : (
                buildQuoteHierarchy(items).map((group, gi) => {
                  const tagNo = String(gi + 1);
                  return (
                    <React.Fragment key={group.key}>
                      {/* Nível 1 — TAG */}
                      <tr className="bg-slate-100">
                        <td className="border border-slate-300 px-1 py-0.5 font-mono font-bold align-top">
                          {tagNo}
                        </td>
                        <td className="border border-slate-300 px-1 py-0.5 font-semibold text-slate-900" colSpan={9}>
                          {[group.tag, group.tagName].filter(Boolean).join(' — ')}
                        </td>
                      </tr>
                      {group.services.map(({ item: it }, si) => {
                        const svcNo = `${tagNo}.${si + 1}`;
                        const launches = (it.launchAssets as any[]) || [];
                        const factor = Number(it.criterionFactor) > 0 ? Number(it.criterionFactor) : 1;
                        const qty = Number(it.quantity) || 0;
                        const qtyTot = Number(it.totalQuantity) || qty * factor;
                        const unit = it.unit || 'un';
                        const unitPrice = Number(it.unitPrice) || 0;
                        const tot = lineTotal(it);
                        const code = it.clientPriceCode || it.serviceCode || it.code || '';
                        const svcLabel = it.serviceName || it.description || it.title || '—';
                        return (
                          <React.Fragment key={it.id || `${group.key}-${si}`}>
                            {/* Nível 2 — Serviço */}
                            <tr className="bg-slate-50/80">
                              <td className="border border-slate-300 px-1 py-0.5 font-mono font-semibold align-top">
                                {svcNo}
                              </td>
                              <td className="border border-slate-300 px-1 py-0.5 align-top">
                                <div className="font-semibold text-slate-900">
                                  {code ? (
                                    <>
                                      <span className="font-mono">{code}</span>
                                      {' — '}
                                    </>
                                  ) : null}
                                  {svcLabel}
                                </div>
                                {it.description &&
                                  it.serviceName &&
                                  it.description !== it.serviceName &&
                                  it.description !== svcLabel && (
                                    <div className="text-[9px] text-slate-600 whitespace-pre-wrap">
                                      {it.description}
                                    </div>
                                  )}
                              </td>
                              <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                                {it.length != null && it.length !== '' ? it.length : '—'}
                              </td>
                              <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                                {it.heightDiameter != null && it.heightDiameter !== ''
                                  ? it.heightDiameter
                                  : '—'}
                              </td>
                              <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                                {factor}
                              </td>
                              <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                                {qty || '—'}
                              </td>
                              <td className="border border-slate-300 px-1 py-0.5 text-right font-mono font-semibold">
                                {qtyTot || '—'}
                              </td>
                              <td className="border border-slate-300 px-1 py-0.5 text-center">{unit}</td>
                              <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                                {formatCurrency(unitPrice)}
                              </td>
                              <td className="border border-slate-300 px-1 py-0.5 text-right font-mono font-semibold">
                                {formatCurrency(tot)}
                              </td>
                            </tr>
                            {/* Nível 3 — Detalhamento */}
                            {launches.map((la: any, li: number) => {
                              const detNo = `${svcNo}.${li + 1}`;
                              const lf =
                                Number(la.criterionFactor ?? la.factor) > 0
                                  ? Number(la.criterionFactor ?? la.factor)
                                  : 1;
                              const lq = Number(la.quantity) || 0;
                              const lqt = Number(la.totalQuantity) || lq * lf;
                              const lup = Number(la.unitPrice ?? unitPrice) || 0;
                              const lt = Number(la.total) || lqt * lup || 0;
                              return (
                                <tr key={la.id || `${detNo}`}>
                                  <td className="border border-slate-300 px-1 py-0.5 font-mono text-slate-600 align-top">
                                    {detNo}
                                  </td>
                                  <td className="border border-slate-300 px-1 py-0.5 align-top pl-3">
                                    <span className="text-slate-800">
                                      {[la.code, la.name || la.description]
                                        .filter(Boolean)
                                        .join(' — ') || 'Detalhamento'}
                                    </span>
                                  </td>
                                  <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                                    {la.length != null && la.length !== '' ? la.length : '—'}
                                  </td>
                                  <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                                    {la.heightDiameter ?? la.diameter ?? '—'}
                                  </td>
                                  <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                                    {lf}
                                  </td>
                                  <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                                    {lq || '—'}
                                  </td>
                                  <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                                    {lqt || '—'}
                                  </td>
                                  <td className="border border-slate-300 px-1 py-0.5 text-center">
                                    {la.unit || unit}
                                  </td>
                                  <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                                    {formatCurrency(lup)}
                                  </td>
                                  <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                                    {formatCurrency(lt)}
                                  </td>
                                </tr>
                              );
                            })}
                          </React.Fragment>
                        );
                      })}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>

          {/* Materiais (se houver) */}
          {materials.length > 0 && (
            <>
              <h3>Materiais</h3>
              <table className="w-full border-collapse text-[9.5px] print-dense mb-2">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-1 py-0.5 text-left">Descrição</th>
                    <th className="border border-slate-300 px-1 py-0.5 text-right">Qtd</th>
                    <th className="border border-slate-300 px-1 py-0.5 text-center">Un.</th>
                    <th className="border border-slate-300 px-1 py-0.5 text-right">Unit.</th>
                    <th className="border border-slate-300 px-1 py-0.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {materials.map((m: any, i: number) => (
                    <tr key={m.id || i}>
                      <td className="border border-slate-300 px-1 py-0.5">
                        {m.description || m.name || '—'}
                      </td>
                      <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                        {Number(m.quantity) || 0}
                      </td>
                      <td className="border border-slate-300 px-1 py-0.5 text-center">
                        {m.unit || 'un'}
                      </td>
                      <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                        {formatCurrency(Number(m.unitPrice) || 0)}
                      </td>
                      <td className="border border-slate-300 px-1 py-0.5 text-right font-mono">
                        {formatCurrency(
                          Number(m.total) ||
                            (Number(m.quantity) || 0) * (Number(m.unitPrice) || 0),
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          <div className="print-totals flex justify-end mb-3">
            <div className="w-56 text-[11px]">
              <div className="flex justify-between border-t border-slate-300 pt-1 font-bold text-sm">
                <span>Total da Proposta</span>
                <span className="font-mono">{formatCurrency(grand)}</span>
              </div>
            </div>
          </div>

          {/* Condições de Faturamento */}
          <h3>Condições de Faturamento</h3>
          <div className="border border-slate-200 rounded p-2 mb-2 text-[10px] whitespace-pre-wrap">
            {(quote as any).paymentTerms ||
              (company as any).defaultPaymentTerms ||
              'Conforme acordo comercial e condições padrão da contratada.'}
          </div>

          {/* Garantias Técnicas */}
          <h3>Garantias Técnicas</h3>
          <div className="border border-slate-200 rounded p-2 mb-2 text-[10px] whitespace-pre-wrap">
            {(quote as any).warrantyTerms ||
              (company as any).defaultWarrantyTerms ||
              'Garantia conforme normas técnicas aplicáveis e termo da contratada.'}
          </div>

          {/* Assinaturas */}
          <div className="grid grid-cols-2 gap-10 mt-8 text-[11px]">
            <div className="text-center">
              <div className="h-12 border-b border-slate-400 mb-1" />
              <p className="font-semibold">Proponente</p>
              <p className="text-slate-600 text-[10px]">{company?.legalName || company?.name || ''}</p>
            </div>
            <div className="text-center">
              <div className="h-12 border-b border-slate-400 mb-1" />
              <p className="font-semibold">Cliente / Contratante</p>
              <p className="text-slate-600 text-[10px]">{quote.clientName}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
