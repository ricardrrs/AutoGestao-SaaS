import React, { useMemo } from 'react';
import { CompanyProfile, TimeSheetReport } from '../types';
import { formatCurrency, formatDate, formatDocument } from '../utils/formatters';
import { printDocument } from '../utils/printDocument';
import { storage } from '../services/storage';
import { DEFAULT_SHIFT } from '../utils/shiftCalc';
import { Printer, X } from 'lucide-react';

interface Props {
  report: TimeSheetReport;
  company: CompanyProfile;
  onClose: () => void;
}

export const TimeSheetPrintModal: React.FC<Props> = ({ report, company, onClose }) => {
  const items = Array.isArray(report.items) ? report.items : [];

  const osNumber = useMemo(() => {
    const pick = (raw?: string | null) => {
      const s = (raw || '').trim();
      if (!s) return '';
      if (/^os[_-]/i.test(s)) return '';
      if (/^[a-z]{2,}_[a-z0-9]+/i.test(s) && !/^(OS|RDO|DHT|BM)[-/]/i.test(s)) return '';
      return s;
    };
    const stored = pick((report as any).workOrderNumber);
    if (stored) return stored;
    try {
      const list = storage.getWorkOrders?.() || [];
      const wo = list.find((w: any) => w.id === report.workOrderId || w.number === report.workOrderId);
      return pick(wo?.number) || wo?.number || (report as any).workOrderNumber || report.workOrderId || '—';
    } catch {
      return (report as any).workOrderNumber || report.workOrderId || '—';
    }
  }, [report]);

  const shiftPerc = useMemo(() => {
    try {
      const shifts = storage.getShifts?.() || [];
      const contracts = storage.getContracts?.() || [];
      const wos = storage.getWorkOrders?.() || [];
      const wo = wos.find((w: any) => w.id === report.workOrderId || w.number === report.workOrderId);
      const ctr = contracts.find(
        (c: any) =>
          c.number === (wo as any)?.contractNumber ||
          c.id === (wo as any)?.contractId,
      );
      const sh = shifts.find((s: any) => s.id === ctr?.shiftId) || shifts[0] || DEFAULT_SHIFT;
      return {
        ot: Number(sh.overtimePercent ?? (report as any).overtimePercent) || 50,
        we: Number(sh.weekendPercent ?? (report as any).weekendPercent) || 100,
        ho: Number(sh.holidayPercent ?? (report as any).holidayPercent) || 100,
        ni: Number(sh.nightPercent ?? (report as any).nightPercent) || 20,
      };
    } catch {
      return { ot: 50, we: 100, ho: 100, ni: 20 };
    }
  }, [report]);

  const totals = useMemo(() => {
    let normal = 0;
    let ex50 = 0;
    let ex100 = 0;
    let night = 0;
    let amount = 0;
    for (const it of items as any[]) {
      normal += Number(it.normalHours) || 0;
      ex50 += Number(it.extraHours50) || 0;
      ex100 += Number(it.extraHours100) || 0;
      night += Number(it.nightHours) || 0;
      amount += Number(it.totalAmount) || 0;
    }
    return { normal, ex50, ex100, night, amount };
  }, [items]);

  const handlePrint = (e?: React.MouseEvent) => {
    const el = (e?.currentTarget as HTMLElement) || undefined;
    printDocument(el);
  };

  return (
    <div data-print-root className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-3 backdrop-blur-xs flex justify-center items-start">
      <div className="relative my-4 w-full max-w-5xl rounded-xl border border-neutral-700 bg-neutral-900 shadow-2xl">
        <div className="no-print flex items-center justify-between border-b border-neutral-800 p-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-sm font-semibold text-amber-400">DHT</span>
            <span className="text-neutral-400 text-xs truncate">· Demonstrativo de Horas Trabalhadas</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0070f2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0060d1]"
            >
              <Printer className="h-3.5 w-3.5" /> Imprimir / Salvar PDF
            </button>
            <button type="button" onClick={onClose} className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white">
              <X className="h-4 w-4" />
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
                DEMONSTRATIVO DE HORAS (DHT)
              </span>
              <p className="font-mono text-lg font-bold text-slate-900 mt-1">{report.id}</p>
              <p className="text-[10px] text-slate-600">
                Período: {formatDate(report.periodStart)} a {formatDate(report.periodEnd)}
              </p>
              <p className="text-[10px] text-slate-600">
                HE {shiftPerc.ot}% · FS/Feriado {shiftPerc.we}%/{shiftPerc.ho}% · Ad. Noturno {shiftPerc.ni}%
              </p>
            </div>
          </div>

          {/* Identification Bar — mesmo padrão do RDO/BM */}
          <div className="grid grid-cols-1 gap-4 mb-4 bg-slate-50 p-3.5 rounded border border-slate-200 text-xs">
            <div>
              <p className="font-semibold text-slate-900 uppercase text-[10px] tracking-wider mb-0.5">
                Cliente / Contratante
              </p>
              <p className="font-bold text-sm text-slate-950">{report.clientName}</p>
              <p className="text-slate-700 mt-0.5">
                Ordem de Serviço: <strong className="font-mono text-slate-900">{osNumber}</strong>
              </p>
              {(report as any).workOrderTitle ? (
                <p className="text-slate-600 text-[11px] truncate">{(report as any).workOrderTitle}</p>
              ) : report.title ? (
                <p className="text-slate-600 text-[11px] truncate">{report.title}</p>
              ) : null}
            </div>
          </div>

          <div className="overflow-x-auto mb-4">
            <table className="w-full text-left text-xs border border-slate-200">
              <thead className="bg-slate-100 text-slate-600">
                <tr>
                  <th className="py-2 px-2 border-b">Profissional &amp; Cargo</th>
                  <th className="py-2 px-2 border-b w-24">Data</th>
                  <th className="py-2 px-2 border-b text-center">Hora Normal</th>
                  <th className="py-2 px-2 border-b text-center">Extra FS e Feriados</th>
                  <th className="py-2 px-2 border-b text-right">Total (R$)</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it: any, idx: number) => {
                  const ot = Number(it.overtimePercent) || shiftPerc.ot;
                  const ni = Number(it.nightPercent) || shiftPerc.ni;
                  const rate = Number(it.hourlyRate) || 0;
                  const norm = Number(it.normalHours) || 0;
                  const ex50 = Number(it.extraHours50) || 0;
                  const night = Number(it.nightHours) || 0;
                  const ex100 = Number(it.extraHours100) || 0;
                  const normVal = norm * rate;
                  const ex50Val = ex50 * rate * (1 + ot / 100);
                  const nightVal = night * rate * (ni / 100);
                  const ex100Val =
                    ex100 * rate * (1 + (it.isHoliday ? shiftPerc.ho : shiftPerc.we) / 100);
                  return (
                    <tr key={it.id || idx} className="border-b border-slate-100 align-top">
                      <td className="py-2 px-2">
                        <p className="font-semibold text-slate-900">
                          {it.role || it.function || 'Função'}
                          {rate > 0 ? (
                            <span className="ml-2 font-mono text-[10px] text-amber-700">
                              {formatCurrency(rate)}/h
                            </span>
                          ) : null}
                        </p>
                        <p className="text-[11px] text-slate-600 whitespace-pre-wrap">
                          {it.professionalName || '—'}
                        </p>
                      </td>
                      <td className="py-2 px-2 font-mono text-[11px]">{it.date ? formatDate(it.date) : '—'}</td>
                      <td className="py-2 px-2 text-center">
                        <p className="font-mono font-semibold">{norm}h</p>
                        <p className="text-[10px] text-slate-500 font-mono">{formatCurrency(normVal)}</p>
                        {ex50 > 0 && (
                          <div className="mt-1 text-[10px] text-amber-800">
                            <p>Extra H.N. ({ot}%): {ex50}h</p>
                            <p className="font-mono">{formatCurrency(ex50Val)}</p>
                          </div>
                        )}
                        {night > 0 && (
                          <div className="mt-1 text-[10px] text-violet-800">
                            <p>Ad. Noturno ({ni}%): {night}h</p>
                            <p className="font-mono">{formatCurrency(nightVal)}</p>
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-2 text-center">
                        <p className="font-mono font-semibold text-rose-700">{ex100}h</p>
                        <p className="text-[10px] text-rose-700/80 font-mono">{formatCurrency(ex100Val)}</p>
                      </td>
                      <td className="py-2 px-2 text-right font-mono font-bold text-emerald-700">
                        {formatCurrency(Number(it.totalAmount) || 0)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-50">
                <tr>
                  <td className="py-2 px-2 font-bold" colSpan={2}>
                    Totais
                  </td>
                  <td className="py-2 px-2 text-center text-[11px]">
                    <p className="font-mono font-bold">{totals.normal.toFixed(2)}h HN</p>
                    {totals.ex50 > 0 && (
                      <p className="font-mono text-amber-800">
                        HE {shiftPerc.ot}%: {totals.ex50.toFixed(2)}h
                      </p>
                    )}
                    {totals.night > 0 && (
                      <p className="font-mono text-violet-800">
                        Ad.Not. {shiftPerc.ni}%: {totals.night.toFixed(2)}h
                      </p>
                    )}
                  </td>
                  <td className="py-2 px-2 text-center font-mono font-bold text-rose-700">
                    {totals.ex100.toFixed(2)}h
                  </td>
                  <td className="py-2 px-2 text-right font-mono font-bold text-emerald-700">
                    {formatCurrency(Number(report.totalBilledAmount) || totals.amount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs mb-6">
            <div className="border rounded p-2 bg-slate-50">
              <p className="text-[10px] uppercase text-slate-500">Horas Normais</p>
              <p className="font-mono font-bold">{totals.normal.toFixed(2)}h</p>
            </div>
            <div className="border rounded p-2 bg-slate-50">
              <p className="text-[10px] uppercase text-slate-500">
                HE após H.N. ({shiftPerc.ot}%)
              </p>
              <p className="font-mono font-bold text-amber-700">{totals.ex50.toFixed(2)}h</p>
            </div>
            <div className="border rounded p-2 bg-slate-50">
              <p className="text-[10px] uppercase text-slate-500">
                Extra FS/Feriado ({shiftPerc.we}%/{shiftPerc.ho}%)
              </p>
              <p className="font-mono font-bold text-rose-700">{totals.ex100.toFixed(2)}h</p>
            </div>
            <div className="border rounded p-2 bg-slate-50">
              <p className="text-[10px] uppercase text-slate-500">Ad. Noturno ({shiftPerc.ni}%)</p>
              <p className="font-mono font-bold text-violet-700">{totals.night.toFixed(2)}h</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 mt-10 pt-4 text-[11px]">
            <div className="text-center">
              {(report as any).contractorSignature ? (
                <img src={(report as any).contractorSignature} alt="Assinatura" className="h-14 object-contain mx-auto mb-1" />
              ) : (
                <div className="h-12 border-b border-slate-400 mb-1" />
              )}
              <p className="font-semibold">Responsável Técnico / Contratada</p>
              <p className="text-slate-600 text-[10px]">{company?.name || ''}</p>
            </div>
            <div className="text-center">
              {(report as any).clientSignature ? (
                <img src={(report as any).clientSignature} alt="Assinatura cliente" className="h-14 object-contain mx-auto mb-1" />
              ) : (
                <div className="h-12 border-b border-slate-400 mb-1" />
              )}
              <p className="font-semibold">Fiscal / Cliente</p>
              <p className="text-slate-600 text-[10px]">{(report as any).clientName || 'Contratante'}</p>
            </div>
          </div>

          <div className="mt-6 text-center text-[10px] text-slate-500 border-t pt-2">
            DHT {report.id} · {company?.name || ''} · OS {osNumber}
          </div>
        </div>
      </div>
    </div>
  );
};
