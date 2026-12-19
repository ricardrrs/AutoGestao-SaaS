/** Utilitários de formatação e download */

export function formatCurrency(value?: number | null): string {
  const n = Number(value) || 0;
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const s = String(value).trim();
  // YYYY-MM-DD (ou prefixo de ISO) → calendário local, sem deslocar fuso
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    return `${m[3]}/${m[2]}/${m[1]}`;
  }
  // DD/MM/YYYY já formatado
  if (/^\d{2}\/\d{2}\/\d{4}/.test(s)) {
    return s.slice(0, 10);
  }
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  // Usa componentes UTC se a string for ISO com Z e só data importa
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('pt-BR');
}

export function formatDocument(doc?: string | null): string {
  if (!doc) return '';
  const digits = String(doc).replace(/\D/g, '');
  if (digits.length === 11) {
    return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  }
  if (digits.length === 14) {
    return digits.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  }
  return String(doc);
}

export function downloadFile(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function toCSV(rows: Record<string, unknown>[], columns?: string[]): string {
  if (!rows.length) return '';
  const cols = columns || Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v == null ? '' : String(v);
    if (/[",;\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const lines = [cols.join(';')];
  for (const row of rows) {
    lines.push(cols.map((c) => esc(row[c])).join(';'));
  }
  return lines.join('\n');
}

/** Link wa.me com número BR normalizado e texto pré-preenchido */
export function createWhatsAppLink(phone: string, text = ''): string {
  let digits = String(phone || '').replace(/\D/g, '');
  if (!digits) {
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  }
  // DDD+número local → adiciona 55
  if (digits.length === 10 || digits.length === 11) {
    digits = `55${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(text || '')}`;
}

type LineCalcInput = {
  quantity?: number | string | null;
  criterionFactor?: number | string | null;
  length?: number | string | null;
  heightDiameter?: number | string | null;
  unitPrice?: number | string | null;
  total?: number | string | null;
  amount?: number | string | null;
  price?: number | string | null;
  [key: string]: unknown;
};

/** Quantidade efetiva da linha (qtd × fator × dimensões opcionais) */
export function lineCalcQty(item?: LineCalcInput | null): number {
  if (!item) return 0;
  const qty = Number(item.quantity);
  const q = Number.isFinite(qty) ? qty : 0;
  const rawFactor = Number(item.criterionFactor);
  const factor = Number.isFinite(rawFactor) && rawFactor > 0 ? rawFactor : 1;

  let dims = 1;
  if (item.length != null && item.length !== '') {
    const len = Number(item.length);
    if (Number.isFinite(len) && len > 0) dims *= len;
  }
  if (item.heightDiameter != null && item.heightDiameter !== '') {
    const h = Number(item.heightDiameter);
    if (Number.isFinite(h) && h > 0) dims *= h;
  }
  return q * factor * dims;
}

/** Total da linha = quantidade efetiva × preço unitário */
export function lineCalcTotal(item?: LineCalcInput | null): number {
  if (!item) return 0;
  const unit = Number(item.unitPrice);
  const price = Number.isFinite(unit) ? unit : 0;
  return lineCalcQty(item) * price;
}

/**
 * Valor monetário de uma linha de item/material.
 * Prefere `total`/`amount` já calculados; senão recalcula.
 */
export function lineAmount(item?: LineCalcInput | null): number {
  if (!item) return 0;
  if (item.total != null && item.total !== '') {
    const t = Number(item.total);
    if (Number.isFinite(t)) return t;
  }
  if (item.amount != null && item.amount !== '') {
    const a = Number(item.amount);
    if (Number.isFinite(a)) return a;
  }
  const unit = item.unitPrice ?? item.price ?? 0;
  return lineCalcTotal({ ...item, unitPrice: unit });
}

/** Retorna nº legível da OS; rejeita só ids internos (ex: os_mxf01lz7_im8v). */
export function isInternalOsId(raw?: string | null): boolean {
  const s = (raw || '').trim();
  if (!s) return true;
  // padrão típico de id interno do sistema
  if (/^os_[a-z0-9]+(_[a-z0-9]+)+$/i.test(s)) return true;
  if (/^os_[a-z0-9]{8,}$/i.test(s)) return true;
  // uuid-like
  if (/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s)) return true;
  return false;
}

export function pickReadableOsNumber(raw?: string | null): string {
  const s = (raw || '').trim();
  if (!s || isInternalOsId(s)) return '';
  return s;
}

export function resolveWorkOrderNumber(
  opts: {
    workOrderId?: string | null;
    workOrderNumber?: string | null;
    workOrders?: Array<{ id?: string; number?: string }>;
  },
): string {
  const fromStored = pickReadableOsNumber(opts.workOrderNumber);
  if (fromStored) return fromStored;
  const list = opts.workOrders || [];
  const id = (opts.workOrderId || '').trim();
  const wo = list.find((w) => w.id === id || w.number === id || w.number === opts.workOrderNumber);
  const fromWo = pickReadableOsNumber(wo?.number);
  if (fromWo) return fromWo;
  // se number da OS existe mas foi classificado interno, ainda assim preferir number sobre id
  if (wo?.number && wo.number !== wo.id) return String(wo.number);
  if (pickReadableOsNumber(id)) return id;
  return wo?.number || id || '—';
}

