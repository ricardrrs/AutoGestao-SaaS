import React, { useEffect, useRef, useState } from 'react';
import { CompanyProfile } from '../types';
import {
  Settings,
  Palette,
  Download,
  Upload,
  Building2,
  Database,
  Sun,
  Moon,
  Sparkles,
  Check,
} from 'lucide-react';

export type AppThemeId = 'horizon' | 'horizon_dark' | 'fiori_3';

export const THEME_STORAGE_KEY = 'autogestao_theme_id';

export function applyAppTheme(themeId: AppThemeId) {
  const root = document.documentElement;
  root.setAttribute('data-sap-theme', themeId === 'fiori_3' ? 'sap_fiori_3' : themeId === 'horizon_dark' ? 'sap_horizon_dark' : 'sap_horizon');
  if (themeId === 'horizon_dark') {
    root.classList.add('dark');
    root.classList.remove('light');
  } else {
    root.classList.add('light');
    root.classList.remove('dark');
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
    // compat legado
    localStorage.setItem('autogestao_theme', themeId === 'horizon_dark' ? 'dark' : 'light');
  } catch {
    /* ignore */
  }
}

export function readStoredTheme(): AppThemeId {
  try {
    const id = localStorage.getItem(THEME_STORAGE_KEY);
    if (id === 'horizon' || id === 'horizon_dark' || id === 'fiori_3') return id;
    const legacy = localStorage.getItem('autogestao_theme');
    if (legacy === 'dark') return 'horizon_dark';
  } catch {
    /* ignore */
  }
  return 'horizon';
}

const THEMES: {
  id: AppThemeId;
  name: string;
  subtitle: string;
  icon: React.ReactNode;
  preview: string;
}[] = [
  {
    id: 'horizon',
    name: 'SAP Horizon (Claro)',
    subtitle: 'Morning Horizon — padrão Fiori 3.0 moderno',
    icon: <Sun className="h-5 w-5" />,
    preview: 'bg-[#f5f6f7] border-[#d9dde1] text-[#1d2d3e]',
  },
  {
    id: 'horizon_dark',
    name: 'SAP Horizon (Escuro)',
    subtitle: 'Evening Horizon — ideal para ambientes com pouca luz',
    icon: <Moon className="h-5 w-5" />,
    preview: 'bg-[#12171c] border-[#2e3742] text-[#f5f6f7]',
  },
  {
    id: 'fiori_3',
    name: 'SAP Fiori 3',
    subtitle: 'Tema clássico Fiori 3 (Quartz Light)',
    icon: <Sparkles className="h-5 w-5" />,
    preview: 'bg-[#f7f7f7] border-[#d9dde1] text-[#32363a]',
  },
];

interface SettingsViewProps {
  company: CompanyProfile;
  onUpdateCompany?: (comp: CompanyProfile) => void;
  onRefreshData?: () => void;
  themeId?: AppThemeId;
  onThemeChange?: (id: AppThemeId) => void;
  onBackupDownload?: () => void | Promise<void>;
  onBackupRestore?: (jsonContent: string) => void | Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  company,
  themeId: themeIdProp,
  onThemeChange,
  onBackupDownload,
  onBackupRestore,
  onRefreshData,
}) => {
  const [themeId, setThemeId] = useState<AppThemeId>(themeIdProp || readStoredTheme());
  const [restoring, setRestoring] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (themeIdProp) setThemeId(themeIdProp);
  }, [themeIdProp]);

  const selectTheme = (id: AppThemeId) => {
    setThemeId(id);
    applyAppTheme(id);
    onThemeChange?.(id);
  };

  return (
    <div className="space-y-4 text-[var(--sap-text,#32363a)]">
      <div className="page-toolbar sticky top-0 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[#d9dde1] rounded-lg px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-[var(--sap-brand-soft,#e8f3ff)] text-[var(--sap-brand,#0070f2)] border border-[var(--sap-brand,#0070f2)]/20">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[var(--sap-text-title,#1d2d3e)] tracking-tight">
              Ajustes & Configurações
            </h1>
            <p className="text-xs text-[#6a6d70]">Tema visual, empresa e manutenção do sistema</p>
          </div>
        </div>
      </div>

      {/* Tema */}
      <section className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[var(--sap-brand,#0070f2)]" />
          <h2 className="text-sm font-bold text-[#1d2d3e]">Tema visual (SAP Fiori)</h2>
        </div>
        <p className="text-xs text-[#6a6d70]">
          A escolha é aplicada em todo o sistema e fica salva neste dispositivo.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {THEMES.map((th) => {
            const active = themeId === th.id;
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => selectTheme(th.id)}
                className={`text-left rounded-lg border p-3 transition-all ${
                  active
                    ? 'border-[var(--sap-brand,#0070f2)] ring-2 ring-[var(--sap-brand,#0070f2)]/25 bg-[var(--sap-brand-soft,#e8f3ff)]'
                    : 'border-[#d9dde1] bg-white hover:border-[var(--sap-brand,#0070f2)]/40'
                }`}
              >
                <div className={`rounded-md border p-3 mb-2 ${th.preview}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      {th.icon}
                      {th.name.split('(')[0].trim()}
                    </span>
                    {active && <Check className="h-4 w-4 text-[var(--sap-brand,#0070f2)]" />}
                  </div>
                  <div className="h-2 rounded bg-current/10 mb-1.5" />
                  <div className="h-2 rounded bg-current/10 w-2/3" />
                </div>
                <p className="text-xs font-semibold text-[#1d2d3e]">{th.name}</p>
                <p className="text-[11px] text-[#6a6d70] mt-0.5">{th.subtitle}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Empresa */}
      <section className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[var(--sap-brand,#0070f2)]" />
          <h2 className="text-sm font-bold text-[#1d2d3e]">Empresa ativa</h2>
        </div>
        <div className="text-xs text-[#32363a] space-y-1">
          <p>
            <span className="text-[#6a6d70]">Nome: </span>
            <strong>{company?.name || '—'}</strong>
          </p>
          <p>
            <span className="text-[#6a6d70]">CNPJ: </span>
            <span className="font-mono">{company?.document || '—'}</span>
          </p>
          <p className="text-[#6a6d70]">
            Para editar dados fiscais, padrões de proposta e técnicos, use o menu{' '}
            <strong>Empresas / Filiais</strong>.
          </p>
        </div>
      </section>

      {/* Manutenção */}
      <section className="sap-tile rounded-lg border border-[#d9dde1] bg-white p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[var(--sap-brand,#0070f2)]" />
          <h2 className="text-sm font-bold text-[#1d2d3e]">Dados e backup</h2>
        </div>
        <p className="text-xs text-[#6a6d70]">
          Os dados de negócio ficam no banco SQLite via API. O backup exporta um JSON completo do tenant.
          A restauração substitui os dados deste tenant pelos do arquivo (não afeta outros tenants).
        </p>
        <div className="flex flex-wrap gap-2">
          {onBackupDownload && (
            <button
              type="button"
              onClick={() => void onBackupDownload()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--sap-brand,#0070f2)] px-3 py-2 text-xs font-semibold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Baixar backup JSON
            </button>
          )}
          {onBackupRestore && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const ok = window.confirm(
                    `Restaurar o backup "${file.name}"?\n\nOs dados atuais deste tenant serão substituídos pelo conteúdo do arquivo. Esta ação não pode ser desfeita pelo sistema.`,
                  );
                  if (!ok) return;
                  setRestoring(true);
                  try {
                    const text = await file.text();
                    await onBackupRestore(text);
                  } finally {
                    setRestoring(false);
                  }
                }}
              />
              <button
                type="button"
                disabled={restoring}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" />
                {restoring ? 'Restaurando…' : 'Restaurar backup JSON'}
              </button>
            </>
          )}
          {onRefreshData && (
            <button
              type="button"
              onClick={onRefreshData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d9dde1] bg-white px-3 py-2 text-xs font-semibold text-[#32363a]"
            >
              Recarregar dados do banco
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
