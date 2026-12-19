import React from 'react';
import { CompanyProfile, DailyReport } from '../types';
import { formatDate, formatDateTime, formatDocument, lineAmount, resolveWorkOrderNumber } from '../utils/formatters';
import { storage } from '../services/storage';
import { parseShiftTimes } from '../utils/shiftCalc';
import { printDocument } from '../utils/printDocument';
import { Printer, X, Sun, Cloud, CloudRain, CheckCircle2 } from 'lucide-react';

interface DailyReportPrintModalProps {
  report: DailyReport;
  company: CompanyProfile;
  onClose: () => void;
  /** Nº legível da OS vinculada (preferir em vez do id interno) */
  workOrderNumber?: string;
}

export const DailyReportPrintModal: React.FC<DailyReportPrintModalProps> = ({
  report,
  company,
  onClose,
  workOrderNumber,
}) => {
  const rdoNumber =
    (report as any).reportNumber ||
    (report as any).number ||
    report.id;

  const osNumber = resolveWorkOrderNumber({
    workOrderId: report.workOrderId,
    workOrderNumber: workOrderNumber || (report as any).workOrderNumber,
    workOrders: (() => {
      try {
        return storage.getWorkOrders?.() || [];
      } catch {
        return [];
      }
    })(),
  });

  const handlePrint = (e?: React.MouseEvent) => {
    const el = (e?.currentTarget as HTMLElement) || undefined;
    printDocument(el);
  };

  const getWeatherIcon = (w: string) => {
    switch (w) {
      case 'chuvoso':
        return <CloudRain className="h-4 w-4 inline mr-1 text-blue-600" />;
      case 'nublado':
        return <Cloud className="h-4 w-4 inline mr-1 text-slate-500" />;
      case 'claro':
      default:
        return <Sun className="h-4 w-4 inline mr-1 text-amber-500" />;
    }
  };

  const getWeatherLabel = (w: string) => {
    switch (w) {
      case 'chuvoso': return 'Chuvoso';
      case 'nublado': return 'Nublado';
      case 'claro':
      default: return 'Céu Claro / Bom';
    }
  };

  const getStageBadge = (stage: string) => {
    switch (stage) {
      case 'before':
        return <span className="bg-amber-100 text-amber-800 border border-amber-300 font-bold px-1.5 py-0.5 rounded text-[10px] uppercase">Antes</span>;
      case 'during':
        return <span className="bg-blue-100 text-blue-800 border border-blue-300 font-bold px-1.5 py-0.5 rounded text-[10px] uppercase">Durante</span>;
      case 'after':
        return <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold px-1.5 py-0.5 rounded text-[10px] uppercase">Depois / Concluído</span>;
      default:
        return null;
    }
  };

  return (
    <div data-print-root className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4 backdrop-blur-xs flex justify-center items-start">
      <div className="relative my-6 w-full max-w-4xl rounded-xl border border-neutral-700 bg-neutral-900 shadow-2xl">
        {/* Controls */}
        <div className="no-print flex items-center justify-between border-b border-neutral-800 p-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold text-amber-400">{rdoNumber}</span>
            <span className="text-neutral-400 text-xs">
              · Relatório Diário de Obra / Serviço (RDO nº {rdoNumber})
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

        {/* Paper Canvas (White A4 representation) */}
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
                RELATÓRIO DIÁRIO DE OBRA (RDO)
              </span>
              <p className="font-mono text-lg font-bold text-slate-900 mt-1">{rdoNumber}</p>
              <p className="text-[10px] text-slate-600 font-semibold">Relatório nº {rdoNumber}</p>
              <p className="text-[10px] text-slate-600">Data: {formatDate(report.date)}</p>
            </div>
          </div>

          {/* Identification Bar */}
          <div className="grid grid-cols-2 gap-4 mb-4 bg-slate-50 p-3.5 rounded border border-slate-200 text-xs">
            <div>
              <p className="font-semibold text-slate-900 uppercase text-[10px] tracking-wider mb-0.5">Cliente / Contratante</p>
              <p className="font-bold text-sm text-slate-950">{report.clientName}</p>
              <p className="text-slate-700 mt-0.5">
                Ordem de Serviço: <strong className="font-mono text-slate-900">{osNumber}</strong>
              </p>
              <p className="text-slate-600 text-[11px] truncate">{(report as any).workOrderTitle}</p>
            </div>
            <div>
              <p className="font-semibold text-slate-900 uppercase text-[10px] tracking-wider mb-0.5">Condições de Trabalho & Clima</p>
              <div className="flex items-center gap-3 text-slate-700 mt-1">
                <span>Manhã: {getWeatherIcon(report.weatherMorning)} {getWeatherLabel(report.weatherMorning)}</span>
                <span>Tarde: {getWeatherIcon(report.weatherAfternoon)} {getWeatherLabel(report.weatherAfternoon)}</span>
              </div>
              <p className="text-slate-700 mt-1">
                Condição do canteiro:{' '}
                <strong className={report.siteCondition === 'praticavel' ? 'text-emerald-700' : 'text-amber-700'}>
                  {report.siteCondition === 'praticavel'
                    ? 'PRATICÁVEL'
                    : report.siteCondition === 'parcial'
                    ? 'PARCIALMENTE PRATICÁVEL'
                    : 'IMPRATICÁVEL'}
                </strong>
              </p>
            </div>
          </div>

          {/* Team and Equipment Tables */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5 text-xs">
            {/* Manpower */}
            <div className="border border-slate-200 rounded p-3 bg-slate-50">
              <h3 className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-2 border-b border-slate-200 pb-1">
                Efetivo de Mão de Obra em Campo (Total: {(Array.isArray((report as any).team) ? (report as any).team : []).reduce((sum: number, t: any) => sum + (Number(t?.quantity) || 0), 0)} profissionais)
              </h3>
              <table className="w-full text-left">
                <thead>
                  <tr className="text-slate-600 border-b border-slate-200 pb-1">
                    <th className="py-0">Nome</th>
                    <th className="py-0">Função</th>
                    <th className="py-0 text-right">Horário</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(Array.isArray((report as any).team) ? (report as any).team : []).map((tm: any, idx: number) => {
                    const names =
                      (Array.isArray(tm.memberNames) && tm.memberNames.length
                        ? tm.memberNames.join(', ')
                        : '') ||
                      tm.name ||
                      (Array.isArray(tm.names) ? tm.names.join(', ') : '') ||
                      '—';
                    const parsed = parseShiftTimes(String(tm.shift || tm.entryTime || ''));
                    const horario =
                      parsed.entryTime && parsed.exitTime
                        ? `${parsed.entryTime} - ${parsed.exitTime}`
                        : parsed.entryTime ||
                          (String(tm.shift || '').match(/\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2}/)?.[0] ||
                            String(tm.shift || '').replace(/.*?(?=\d{1,2}:\d{2})/, '') ||
                            '—');
                    return (
                      <tr key={tm.id || idx}>
                        <td className="py-1 text-slate-800 font-medium">{names}</td>
                        <td className="py-1 text-slate-700">{tm.role || tm.function || '—'}</td>
                        <td className="py-1 text-right text-slate-600 font-mono text-[11px] whitespace-nowrap">{horario}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Equipment */}
            <div className="border border-slate-200 rounded p-3 bg-slate-50">
              <h3 className="font-bold text-slate-900 uppercase text-[10px] tracking-wider mb-2 border-b border-slate-200 pb-1">
                Equipamentos e Ferramental Alocado
              </h3>
              <ul className="space-y-1 text-slate-700 text-[11px]">
                {report.equipmentUsed.map((eq, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                    <span>{eq}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Activities Narrative */}
          <div className="mb-5">
            <h3 className="text-[10px] font-bold text-[#0070f2] uppercase tracking-wide border-b border-[#d5dadd] pb-0.5 mb-1">
              Atividades Técnicas Realizadas no Período
            </h3>
            <p className="text-xs text-slate-800 whitespace-pre-line leading-relaxed bg-slate-50 p-3.5 rounded border border-slate-200">
              {(report as any).activitiesPerformed || (report as any).activities || '—'}
            </p>
          </div>

          {/* Delays & Safety DDS */}
          <div className="grid grid-cols-2 gap-4 mb-5 text-xs">
            <div className="p-3 bg-slate-50 rounded border border-slate-200">
              <p className="font-bold text-slate-900 uppercase text-[10px] mb-1">Ocorrências / Interferências:</p>
              <p className="text-slate-700 text-[11px] leading-relaxed">{report.delaysOrBlockers}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded border border-slate-200">
              <p className="font-bold text-slate-900 uppercase text-[10px] mb-1">Diálogo Diário de Segurança (DDS) & SMS:</p>
              <p className="text-slate-700 text-[11px] leading-relaxed">{report.safetyDDS}</p>
            </div>
          </div>

          {/* PHOTO INSPECTION GALLERY */}
          {Array.isArray((report as any).photos) && (report as any).photos.length > 0 && (
            <div className="mb-6">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide border-b border-slate-300 pb-1 mb-3">
                Comprovação Fotográfica dos Serviços Executados ({(report as any).photos.length} Fotos)
              </h3>
              <div className="grid grid-cols-2 gap-3 print:grid-cols-2">
                {((report as any).photos as any[]).map((ph: any) => (
                  <div key={ph.id || ph.url} className="border border-slate-300 rounded p-2 bg-white flex flex-col break-inside-avoid print-photo-card">
                    <div
                      className="print-photo-frame w-full bg-slate-50 rounded border border-slate-200 overflow-hidden mb-2"
                      style={{ height: '260px', minHeight: '260px' }}
                    >
                      <img
                        src={ph.url}
                        alt={(ph as any).caption || 'Foto'}
                        className="print-photo"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'contain',
                          objectPosition: 'center',
                        }}
                      />
                    </div>
                    <div>
                      <div className="mb-1">{getStageBadge(ph.stage)}</div>
                      <p className="text-[11px] text-slate-800 font-medium leading-tight">{ph.caption}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 border-t border-slate-300 pt-6 mt-6">
            <div className="text-center flex flex-col items-center">
              {report.contractorSignature ? (
                <img src={report.contractorSignature} alt="Assinatura Contratada" className="h-16 object-contain mb-1" />
              ) : (
                <div className="h-16 flex items-end justify-center w-full pb-1">
                  <div className="w-48 border-b border-slate-400"></div>
                </div>
              )}
              <p className="font-semibold text-xs text-slate-900">{report.contractorName}</p>
              <p className="text-[10px] text-slate-500">Responsável Técnico / Contratada ({company.name})</p>
            </div>

            <div className="text-center flex flex-col items-center">
              {report.clientSignature ? (
                <img src={report.clientSignature} alt="Assinatura Fiscal" className="h-16 object-contain mb-1" />
              ) : (
                <div className="h-16 flex items-end justify-center w-full pb-1">
                  <div className="w-48 border-b border-slate-400"></div>
                </div>
              )}
              <p className="font-semibold text-xs text-slate-900">
                {report.clientInspectorName || 'Fiscalização do Cliente'} {report.requesterRole ? `(${report.requesterRole})` : ''}
              </p>
              <p className="text-[10px] text-slate-500">Solicitante / Fiscal de Obra · {report.clientName}</p>
            </div>
          </div>

          <div className="mt-8 text-center text-[10px] text-[#758ca4] border-t border-slate-100 pt-2">
            RDO gerado autonomamente via AutoGestão Serviços · Registros locais auditáveis · {formatDateTime(new Date().toISOString())}
          </div>
        </div>
      </div>
    </div>
  );
};
