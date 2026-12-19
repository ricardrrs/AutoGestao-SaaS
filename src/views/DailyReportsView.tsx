import React, { useMemo, useState } from 'react';
import { DailyReport, WorkOrder } from '../types';
import { formatDate } from '../utils/formatters';
import {
  Search,
  Plus,
  Printer,
  Edit2,
  Trash2,
  Camera,
  Users,
  Sun,
  CloudRain,
  Cloud,
  CheckCircle2,
} from 'lucide-react';

interface DailyReportsViewProps {
  reports?: DailyReport[] | null;
  workOrders?: WorkOrder[] | null;
  onNewReport: () => void;
  onEditReport: (report: DailyReport) => void;
  onDeleteReport: (id: string) => void;
  onPrintReport: (report: DailyReport) => void;
  onPrintPhotoReport?: (report: DailyReport) => void;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function safeStr(value: unknown, fallback = ''): string {
  if (value == null) return fallback;
  return String(value);
}

export const DailyReportsView: React.FC<DailyReportsViewProps> = ({
  reports,
  workOrders,
  onNewReport,
  onEditReport,
  onDeleteReport,
  onPrintReport,
  onPrintPhotoReport,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const reportList = useMemo(() => asArray<DailyReport>(reports), [reports]);
  const orderList = useMemo(() => asArray<WorkOrder>(workOrders), [workOrders]);

  const resolveOsNumber = (r: DailyReport): string => {
    const isInternal = (v: unknown) => {
      const s = safeStr(v).trim();
      if (!s) return true;
      if (/^os_[a-z0-9]+(_[a-z0-9]+)+$/i.test(s)) return true;
      if (/^os_[a-z0-9]{8,}$/i.test(s)) return true;
      return false;
    };
    const stored = safeStr((r as any).workOrderNumber).trim();
    if (stored && !isInternal(stored)) return stored;
    const woId = safeStr((r as any).workOrderId);
    const wo = orderList.find((w) => w.id === woId || w.number === woId);
    if (wo?.number && !isInternal(wo.number)) return String(wo.number);
    return safeStr(wo?.number || stored || woId, '—');
  };

  const resolveRdoNumber = (r: DailyReport): string =>
    safeStr((r as any).reportNumber || (r as any).number || r.id, '—');

  const filteredReports = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return reportList.filter((r) => {
      try {
        const osNum = resolveOsNumber(r).toLowerCase();
        const rdoNum = resolveRdoNumber(r).toLowerCase();
        const client = safeStr(r.clientName).toLowerCase();
        const title = safeStr((r as any).workOrderTitle).toLowerCase();
        const activities = safeStr(
          (r as any).activitiesPerformed || (r as any).activities,
        ).toLowerCase();
        const id = safeStr(r.id).toLowerCase();

        const matchesSearch =
          !term ||
          rdoNum.includes(term) ||
          id.includes(term) ||
          client.includes(term) ||
          osNum.includes(term) ||
          title.includes(term) ||
          activities.includes(term);

        const status = safeStr(r.status);
        const matchesStatus = statusFilter === 'all' || status === statusFilter;
        return matchesSearch && matchesStatus;
      } catch {
        return statusFilter === 'all';
      }
    });
  }, [reportList, orderList, searchTerm, statusFilter]);

  const getWeatherIcon = (w?: string) => {
    switch (w) {
      case 'chuvoso':
        return <CloudRain className="h-3.5 w-3.5 text-blue-400" />;
      case 'nublado':
        return <Cloud className="h-3.5 w-3.5 text-neutral-400" />;
      case 'claro':
      default:
        return <Sun className="h-3.5 w-3.5 text-amber-400" />;
    }
  };

  return (
    <div className="space-y-2">
      <div className="page-toolbar space-y-1">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-100">
            Relatórios Diários de Obra / Serviço (RDO)
          </h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Registro diário de execução, equipe, clima e fotos de campo
          </p>
        </div>
        <button
          type="button"
          onClick={onNewReport}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-neutral-950 hover:bg-amber-400 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Novo RDO com Fotos
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por RDO, cliente, OS vinculada ou atividade..."
            className="w-full rounded-lg border border-neutral-800 bg-neutral-900 pl-9 pr-3 py-2 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto">
          {[
            { id: 'all', label: 'Todos', count: reportList.length },
            {
              id: 'draft',
              label: 'Rascunho',
              count: reportList.filter((r) => r.status === 'draft').length,
            },
            {
              id: 'submitted',
              label: 'Enviados',
              count: reportList.filter((r) => r.status === 'submitted').length,
            },
            {
              id: 'approved',
              label: 'Aprovados',
              count: reportList.filter((r) => r.status === 'approved').length,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors ${
                statusFilter === tab.id
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/40'
                  : 'bg-neutral-900 text-neutral-400 border border-neutral-800 hover:text-neutral-200'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>
    </div>


      {filteredReports.length === 0 ? (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-12 text-center space-y-3">
          <Camera className="h-10 w-10 text-neutral-600 mx-auto" />
          <p className="text-sm font-medium text-neutral-300">Nenhum relatório diário encontrado.</p>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            Crie o primeiro RDO para documentar a execução em campo, equipe presente e fotos.
          </p>
          <button
            type="button"
            onClick={onNewReport}
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-neutral-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            Criar Primeiro RDO
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredReports.map((report, index) => {
            const team = asArray<any>((report as any).team);
            const photos = asArray<any>((report as any).photos);
            const totalManpower = team.reduce(
              (sum, t) => sum + (Number(t?.quantity) || 0),
              0,
            );
            const rdoNumber = resolveRdoNumber(report);
            const osNumber = resolveOsNumber(report);
            const weatherMorning = safeStr((report as any).weatherMorning || (report as any).weather, 'claro');
            const weatherAfternoon = safeStr((report as any).weatherAfternoon, weatherMorning);
            const key = safeStr(report.id, `rdo-${index}`);

            return (
              <div
                key={key}
                className="rounded-xl border border-neutral-800 bg-neutral-900 p-5 flex flex-col justify-between hover:border-neutral-700 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-amber-400">{rdoNumber}</span>
                        <span className="text-neutral-500 text-xs">·</span>
                        <span className="text-xs text-neutral-400 font-semibold">RDO nº {rdoNumber}</span>
                        <span className="text-neutral-500 text-xs">·</span>
                        <span className="text-xs text-neutral-400 font-mono">
                          {formatDate((report as any).date)}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-neutral-100 mt-1">
                        {safeStr(report.clientName, 'Cliente não informado')}
                      </h3>
                      <p className="text-xs text-neutral-400 font-mono mt-0.5">
                        OS: {osNumber}
                        {(report as any).workOrderTitle
                          ? ` — ${safeStr((report as any).workOrderTitle)}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onPrintReport(report)}
                        title="Imprimir ou Salvar RDO em PDF"
                        className="p-1.5 text-neutral-400 hover:text-amber-400 hover:bg-neutral-800 rounded transition-colors"
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                      {onPrintPhotoReport && (
                        <button
                          type="button"
                          title="Relatório Fotográfico"
                          onClick={() => onPrintPhotoReport(report)}
                          className="p-1.5 text-neutral-400 hover:text-sky-400 hover:bg-neutral-800 rounded transition-colors"
                        >
                          <Camera className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditReport(report)}
                        title="Editar RDO"
                        className="p-1.5 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 rounded transition-colors"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`Deseja excluir o relatório diário ${rdoNumber}?`)) {
                            onDeleteReport(safeStr(report.id));
                          }
                        }}
                        title="Excluir RDO"
                        className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-neutral-800 rounded transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="flex items-center gap-1 text-neutral-300">
                      {getWeatherIcon(weatherMorning)}
                      <span>
                        Clima: {weatherMorning}/{weatherAfternoon}
                      </span>
                    </span>
                    <span aria-hidden="true" className="text-neutral-600">
                      ·
                    </span>
                    <span className="flex items-center gap-1 text-neutral-300">
                      <Users className="h-3.5 w-3.5 text-neutral-400" />
                      <span>{totalManpower} profissionais</span>
                    </span>
                    <span aria-hidden="true" className="text-neutral-600">
                      ·
                    </span>
                    <span className="flex items-center gap-1 text-neutral-300">
                      <Camera className="h-3.5 w-3.5 text-amber-400" />
                      <span>{photos.length} fotos</span>
                    </span>
                  </div>

                  <div className="mt-3 text-xs text-neutral-300 line-clamp-3 leading-relaxed">
                    {safeStr(
                      (report as any).activitiesPerformed || (report as any).activities,
                      'Sem descrição de atividades.',
                    )}
                  </div>

                  {photos.length > 0 && (
                    <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
                      {photos.slice(0, 4).map((p: any, idx: number) => (
                        <div
                          key={safeStr(p?.id, `ph-${idx}`)}
                          className="relative w-16 h-12 rounded overflow-hidden bg-black shrink-0 border border-neutral-700 flex items-center justify-center"
                        >
                          {p?.url ? (
                            <img
                              src={p.url}
                              alt={safeStr(p?.caption, 'Foto')}
                              className="max-w-full max-h-full object-contain"
                            />
                          ) : (
                            <Camera className="h-4 w-4 text-neutral-600" />
                          )}
                        </div>
                      ))}
                      {photos.length > 4 && (
                        <span className="text-[11px] text-neutral-500 font-mono">
                          +{photos.length - 4} mais
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-800 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    {(report as any).clientSignature ? (
                      <span className="flex items-center gap-1 text-emerald-400 font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Validado pela Fiscalização
                      </span>
                    ) : (
                      <span className="text-amber-400/80 italic">Aguardando visto do fiscal</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {onPrintPhotoReport && (
                      <button
                        type="button"
                        title="Relatório Fotográfico"
                        onClick={() => onPrintPhotoReport(report)}
                        className="flex items-center gap-1 text-sky-400 hover:text-sky-300 font-semibold text-[11px]"
                      >
                        <Camera className="h-3.5 w-3.5" /> Fotos
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onPrintReport(report)}
                      className="flex items-center gap-1 text-amber-400 hover:text-amber-300 font-semibold text-[11px]"
                    >
                      Visualizar RDO Completo →
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DailyReportsView;
