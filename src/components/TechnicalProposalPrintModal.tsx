import React from 'react';
import { CompanyProfile, Quote, TechnicalProposal, TechnicalServiceDetail } from '../types';
import { formatDate, formatDateTime, formatDocument } from '../utils/formatters';
import { printDocument } from '../utils/printDocument';
import { Printer, X } from 'lucide-react';

interface Props {
  quote: Quote;
  company: CompanyProfile;
  onClose: () => void;
}

const Section: React.FC<{ title: string; children?: React.ReactNode }> = ({ title, children }) => {
  if (!children) return null;
  const text = typeof children === 'string' ? children.trim() : children;
  if (!text) return null;
  return (
    <div className="mb-3">
      <h3 className="text-[10px] font-bold text-[#0070f2] uppercase tracking-wide border-b border-[#d5dadd] pb-0.5 mb-1">
        {title}
      </h3>
      <div className="text-[11px] text-slate-800 whitespace-pre-wrap leading-snug">{children}</div>
    </div>
  );
};

export const TechnicalProposalPrintModal: React.FC<Props> = ({ quote, company, onClose }) => {
  const tp: TechnicalProposal = quote.technicalProposal || {};
  const details: TechnicalServiceDetail[] = (() => {
    const items = quote.items || [];
    const byId = new Map(items.map((it: any) => [it.id, it]));
    if (tp.serviceDetails && tp.serviceDetails.length > 0) {
      return tp.serviceDetails.map((d, i) => {
        const it: any = (d.lineItemId && byId.get(d.lineItemId)) || items[i] || {};
        return {
          ...d,
          equipmentTag: d.equipmentTag || it.equipmentTag || '',
          equipmentName: d.equipmentName || it.equipmentName || '',
          launchAssets: (d as any).launchAssets || it.launchAssets || [],
        };
      });
    }
    return items.map((it: any, i: number) => ({
      id: it.id || `td_${i}`,
      lineItemId: it.id,
      serviceId: it.serviceId,
      description: it.description || '',
      equipmentTag: it.equipmentTag || '',
      equipmentName: it.equipmentName || '',
      launchAssets: it.launchAssets || [],
      technicalSpec: '',
    }));
  })();

  /** Agrupa por serviço (serviceId ou descrição): um bloco por serviço + lista de TAGs */
  type ServiceGroup = {
    key: string;
    description: string;
    tags: string[];
    detail: TechnicalServiceDetail;
  };
  const serviceGroups: ServiceGroup[] = (() => {
    const map = new Map<string, ServiceGroup>();
    const order: string[] = [];
    details.forEach((d) => {
      const desc = (d.description || '').trim();
      const key = String(d.serviceId || desc || d.id || '').trim() || `_anon_${order.length}`;
      const tagLabel = [d.equipmentTag, d.equipmentName].filter(Boolean).join(' — ').trim();
      let g = map.get(key);
      if (!g) {
        g = {
          key,
          description: desc || '—',
          tags: [],
          detail: d,
        };
        map.set(key, g);
        order.push(key);
      } else {
        // Preferir detalhamento técnico preenchido se o primeiro estiver vazio
        const cur = g.detail;
        if (!(cur.technicalSpec || '').trim() && (d.technicalSpec || '').trim()) g.detail = d;
        else if (!(cur.applicationMethod || '').trim() && (d.applicationMethod || '').trim()) g.detail = { ...cur, ...d };
      }
      if (tagLabel && !g.tags.includes(tagLabel)) {
        g.tags.push(tagLabel);
      }
    });
    return order.map((k) => map.get(k)!);
  })();

  const handlePrint = (e?: React.MouseEvent) => {
    printDocument((e?.currentTarget as HTMLElement) || undefined);
  };

  return (
    <div data-print-root className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4 backdrop-blur-xs flex justify-center items-start">
      <div className="relative my-6 w-full max-w-4xl rounded-xl border border-neutral-700 bg-neutral-900 shadow-2xl">
        <div className="no-print flex items-center justify-between border-b border-neutral-800 p-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold text-sky-400">{quote.id}</span>
            <span className="text-neutral-400 text-xs">· Proposta Técnica</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 rounded-lg bg-[#0070f2] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0060d1]"
            >
              <Printer className="h-4 w-4" />
              Imprimir / Salvar PDF
            </button>
            <button onClick={onClose} className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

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
                PROPOSTA TÉCNICA
              </span>
              <p className="font-mono text-lg font-bold text-slate-900 mt-1">{(quote as any).number || quote.id}</p>
              <p className="text-[10px] text-slate-600">Data: {formatDate(quote.issueDate)}</p>
            </div>
          </div>

          <div className="mb-2 bg-[#f5f6f7] p-2 rounded border border-[#d5dadd] text-xs">
            <p className="font-semibold text-slate-900 uppercase text-[10px] tracking-wider mb-1">Cliente / Obra</p>
            <p className="font-bold text-sm text-slate-950">{quote.clientName}</p>
            {quote.clientDocument && <p className="text-slate-700">CNPJ/CPF: {formatDocument(quote.clientDocument)}</p>}
            {(quote.contractNumber || quote.projectName) && (
              <p className="text-slate-700 mt-0.5">
                {quote.contractNumber && <>CT: <span className="font-mono font-semibold">{quote.contractNumber}</span></>}
                {quote.contractNumber && quote.projectName && ' · '}
                {quote.projectName && <>Projeto: {quote.projectName}</>}
                {quote.projectCode && <> · WBS: <span className="font-mono">{quote.projectCode}</span></>}
                {quote.purchaseOrderNumber && <> · OC: <span className="font-mono">{quote.purchaseOrderNumber}</span></>}
              </p>
            )}
            <p className="text-slate-800 mt-1 font-medium">{quote.title}</p>
          </div>

          <Section title="1. Objetivo">{tp.objective}</Section>
          <Section title="2. Escopo Técnico">{tp.scope}</Section>
          <Section title="3. Metodologia de Execução">{tp.methodology}</Section>
          <Section title="4. Normas e Padrões Aplicáveis">{tp.standards}</Section>
          <Section title="5. Especificação de Materiais">{tp.materialsSpec}</Section>

          <div className="mb-3">
            <h3 className="text-[10px] font-bold text-[#0070f2] uppercase tracking-wide border-b border-[#d5dadd] pb-0.5 mb-1">
              6. Detalhamento Técnico por Serviço
            </h3>
            <table className="w-full text-left text-xs border border-slate-300 border-collapse">
              <thead className="bg-[#eff1f2] text-[#556b82] font-semibold">
                <tr>
                  <th colSpan={4} className="py-1 px-1.5 border border-slate-300 text-center uppercase tracking-wide text-[10px]">
                    Serviço / Descrição
                  </th>
                </tr>
                <tr>
                  <th className="py-1 px-1.5 border border-slate-300 w-[34%]">Especificação Técnica</th>
                  <th className="py-1 px-1.5 border border-slate-300 w-[28%]">Método de Aplicação</th>
                  <th className="py-1 px-1 border border-slate-300 text-center w-[19%]">Espessura</th>
                  <th className="py-1 px-1 border border-slate-300 text-center w-[19%]">Acabamento</th>
                </tr>
              </thead>
              <tbody>
                {serviceGroups.map((g, idx) => {
                  const d = g.detail;
                  return (
                    <React.Fragment key={g.key || idx}>
                      <tr className="bg-white">
                        <td colSpan={4} className="py-1.5 px-1.5 border border-slate-300 font-medium text-slate-900 leading-tight">
                          <span className="text-slate-800 font-semibold">{g.description}</span>
                          {g.tags.length > 0 ? (
                            <div className="mt-0.5">
                              <span className="text-[10px] text-slate-500 uppercase tracking-wide mr-1">TAG{g.tags.length > 1 ? 's' : ''}:</span>
                              <span className="font-mono font-bold text-[#0070f2]">
                                {g.tags.join(', ')}
                              </span>
                            </div>
                          ) : null}
                          {(d.density || d.operatingTemp || d.norms) ? (
                            <div className="text-[10px] text-slate-600 mt-0.5">
                              {[
                                d.density ? `Densidade: ${d.density}` : '',
                                d.operatingTemp ? `Temp.: ${d.operatingTemp}` : '',
                                d.norms ? `Normas: ${d.norms}` : '',
                              ].filter(Boolean).join(' · ')}
                            </div>
                          ) : null}
                        </td>
                      </tr>
                      <tr className="bg-slate-50/50">
                        <td className="py-1 px-1.5 border border-slate-300 text-slate-800 whitespace-pre-wrap align-top">{d.technicalSpec || '—'}</td>
                        <td className="py-1 px-1.5 border border-slate-300 text-slate-800 whitespace-pre-wrap align-top">{d.applicationMethod || '—'}</td>
                        <td className="py-1 px-1 border border-slate-300 text-center text-slate-700 align-top">{d.thickness || '—'}</td>
                        <td className="py-1 px-1 border border-slate-300 text-center text-slate-700 align-top">{d.finish || '—'}</td>
                      </tr>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Section title="7. Segurança e Meio Ambiente (HSE)">{tp.safety}</Section>
          <Section title="8. Controle de Qualidade e Inspeção">{tp.quality}</Section>
          <Section title="9. Equipamentos e Ferramentas">{tp.equipmentTools}</Section>
          <Section title="10. Premissas">{tp.premises}</Section>
          <Section title="11. Exclusões">{tp.exclusions}</Section>
          <Section title="12. Equipe Técnica">{tp.teamNotes}</Section>
          <Section title="13. Cronograma / Prazo Técnico">{tp.scheduleNotes || (quote.executionDays ? `Prazo de execução previsto: ${quote.executionDays} dias úteis.` : '')}</Section>

          <div className="grid grid-cols-2 gap-8 border-t border-slate-300 pt-6 mt-6">
            <div className="text-center flex flex-col items-center">
              <div className="h-16 flex items-end justify-center w-full pb-1">
                <div className="w-48 border-b border-slate-400" />
              </div>
              <p className="font-semibold text-xs text-slate-900">{company.name}</p>
              <p className="text-[10px] text-slate-500">Responsável Técnico / Engenharia</p>
            </div>
            <div className="text-center flex flex-col items-center">
              <div className="h-16 flex items-end justify-center w-full pb-1">
                <div className="w-48 border-b border-slate-400" />
              </div>
              <p className="font-semibold text-xs text-slate-900">{quote.clientName}</p>
              <p className="text-[10px] text-slate-500">Ciência do Cliente (Data: ____/____/______)</p>
            </div>
          </div>

          <div className="mt-8 text-center text-[10px] text-[#758ca4] border-t border-slate-100 pt-2">
            Proposta Técnica · AutoGestão Serviços · {formatDateTime(new Date().toISOString())}
          </div>
        </div>
      </div>
    </div>
  );
};
