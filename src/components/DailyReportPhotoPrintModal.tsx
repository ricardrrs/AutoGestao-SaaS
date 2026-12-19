import React, { useMemo } from 'react';
import { CompanyProfile, DailyReport, WorkOrder } from '../types';
import { formatDate, formatDocument, resolveWorkOrderNumber } from '../utils/formatters';
import { printDocument } from '../utils/printDocument';
import { storage } from '../services/storage';
import { Printer, X } from 'lucide-react';

interface Props {
  report: DailyReport;
  company: CompanyProfile;
  onClose: () => void;
  workOrderNumber?: string;
  workOrders?: WorkOrder[];
}

function stageLabel(stage?: string) {
  const s = (stage || '').toLowerCase();
  if (s === 'before' || s === 'antes') {
    return {
      text: 'Antes',
      cls: 'bg-amber-100 text-amber-800 border border-amber-300 font-bold px-1.5 py-0.5 rounded text-[10px] uppercase',
    };
  }
  if (s === 'during' || s === 'durante') {
    return {
      text: 'Durante',
      cls: 'bg-blue-100 text-blue-800 border border-blue-300 font-bold px-1.5 py-0.5 rounded text-[10px] uppercase',
    };
  }
  if (s === 'after' || s === 'depois' || s === 'after_service') {
    return {
      text: 'Depois / Concluído',
      cls: 'bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold px-1.5 py-0.5 rounded text-[10px] uppercase',
    };
  }
  return {
    text: stage || 'Foto',
    cls: 'bg-slate-100 text-slate-700 border border-slate-300 font-bold px-1.5 py-0.5 rounded text-[10px] uppercase',
  };
}

export const DailyReportPhotoPrintModal: React.FC<Props> = ({
  report,
  company,
  onClose,
  workOrderNumber,
  workOrders = [],
}) => {
  const photos = Array.isArray((report as any).photos) ? ((report as any).photos as any[]) : [];
  const rdoNumber =
    (report as any).reportNumber ||
    (report as any).number ||
    report.id;

  const osNumber = useMemo(() => {
    let list = workOrders;
    if (!list.length) {
      try {
        list = storage.getWorkOrders?.() || [];
      } catch {
        list = [];
      }
    }
    return resolveWorkOrderNumber({
      workOrderId: report.workOrderId,
      workOrderNumber: workOrderNumber || (report as any).workOrderNumber,
      workOrders: list,
    });
  }, [report, workOrderNumber, workOrders]);

  const osTitle = useMemo(() => {
    const direct =
      (report as any).workOrderTitle ||
      (report as any).title ||
      '';
    if (String(direct).trim()) return String(direct).trim();
    let list = workOrders;
    if (!list.length) {
      try {
        list = storage.getWorkOrders?.() || [];
      } catch {
        list = [];
      }
    }
    const wo = list.find(
      (w: any) => w.id === report.workOrderId || w.number === report.workOrderId,
    );
    return (wo?.title || '').trim();
  }, [report, workOrders]);

  const handlePrint = (e?: React.MouseEvent) => {
    const el = (e?.currentTarget as HTMLElement) || undefined;
    printDocument(el);
  };

  const c = company as any;

  return (
    <div
      data-print-root
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4 backdrop-blur-xs flex justify-center items-start"
    >
      <div className="relative my-6 w-full max-w-4xl rounded-xl border border-neutral-700 bg-neutral-900 shadow-2xl">
        {/* Controls — mesmo padrão do RDO */}
        <div className="no-print flex items-center justify-between border-b border-neutral-800 p-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold text-amber-400">{rdoNumber}</span>
            <span className="text-neutral-400 text-xs">
              · Relatório Fotográfico (RDO nº {rdoNumber})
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

        {/* Paper Canvas — mesmas classes do RDO */}
        <div className="print-page bg-white text-[#1d2d3e] p-4 sm:p-5 text-[11px] leading-snug shadow-inner font-sans rounded-b-xl print:rounded-none">
          {/* Cabeçalho — padrão Proposta Comercial */}
          <div className="print-header flex justify-between items-start gap-4 border-b-2 border-slate-800 pb-2 mb-3">
            <div className="flex items-start gap-3 min-w-0">
              {c?.logoUrl ? (
                <img src={c?.logoUrl || ''} alt="" className="h-14 max-w-[130px] object-contain" />
              ) : null}
              <div>
                <h1 className="text-base font-bold text-slate-900">{c?.legalName || c?.name || ''}</h1>
                <p className="text-[10px] text-slate-600">CNPJ: {formatDocument(c?.document || '')}</p>
                {(c?.address || c?.city) && (
                  <p className="text-[10px] text-slate-600">
                    {[c?.address, c?.city, c?.state].filter(Boolean).join(' — ')}
                  </p>
                )}
                <p className="text-[10px] text-slate-600">
                  {[c?.phone, c?.email].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-block bg-slate-900 text-white font-mono text-xs font-bold px-3 py-1 rounded">
                RELATÓRIO FOTOGRÁFICO
              </span>
              <p className="font-mono text-lg font-bold text-slate-900 mt-1">{rdoNumber}</p>
              <p className="text-[10px] text-slate-600 font-semibold">Relatório nº {rdoNumber}</p>
              <p className="text-[10px] text-slate-600">Data: {formatDate(report.date as string)}</p>
            </div>
          </div>

          {/* Identification Bar — mesma estrutura do RDO (grid 2 colunas) */}
          <div className="grid grid-cols-2 gap-4 mb-4 bg-slate-50 p-3.5 rounded border border-slate-200 text-xs">
            <div>
              <p className="font-semibold text-slate-900 uppercase text-[10px] tracking-wider mb-0.5">
                Cliente / Contratante
              </p>
              <p className="font-bold text-sm text-slate-950">
                {(report as any).clientName || '—'}
              </p>
              <p className="text-slate-700 mt-0.5">
                Ordem de Serviço:{' '}
                <strong className="font-mono text-slate-900">{osNumber}</strong>
              </p>
              <p className="text-slate-600 text-[11px] truncate">{(report as any).workOrderTitle || osTitle}</p>
            </div>
            <div>
              <p className="font-semibold text-slate-900 uppercase text-[10px] tracking-wider mb-0.5">
                Comprovação Fotográfica
              </p>
              <p className="text-slate-700 mt-1">
                Total de registros:{' '}
                <strong className="text-slate-900">{photos.length}</strong>
              </p>
              <p className="text-slate-600 text-[11px] mt-1">
                Etapas: Antes · Durante · Depois / Concluído
              </p>
            </div>
          </div>

          {photos.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhuma foto neste RDO.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {photos.map((ph, i) => {
                const st = stageLabel(ph.stage || ph.phase || ph.moment);
                return (
                  <div
                    key={ph.id || i}
                    className="border border-slate-200 rounded-lg overflow-hidden break-inside-avoid"
                  >
                    <div
                      className="bg-slate-50 flex items-center justify-center"
                      style={{ height: '260px', minHeight: '260px' }}
                    >
                      <img
                        src={ph.url}
                        alt={ph.caption || `Foto ${i + 1}`}
                        className="print-photo"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'contain',
                          objectPosition: 'center',
                        }}
                      />
                    </div>
                    <div className="px-2 py-2 space-y-1">
                      <span className={st.cls}>{st.text}</span>
                      <p className="text-[11px] font-medium text-slate-800">
                        {ph.caption || `Foto ${i + 1}`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-2 gap-10 mt-10 pt-4 text-[11px]">
            <div className="text-center">
              {(report as any).contractorSignature ? (
                <img src={(report as any).contractorSignature} alt="Assinatura" className="h-14 object-contain mx-auto mb-1" />
              ) : (
                <div className="h-12 border-b border-slate-400 mb-1" />
              )}
              <p className="font-semibold">Responsável Técnico / Contratada</p>
              <p className="text-slate-600 text-[10px]">{(report as any).companyName || company?.name || ''}</p>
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

          <div className="mt-6 pt-3 border-t border-slate-200 text-center text-[10px] text-slate-500">
            Relatório Fotográfico · RDO nº {rdoNumber} · OS {osNumber} ·{' '}
            {formatDate(report.date as string)}
          </div>
        </div>
      </div>
    </div>
  );
};
