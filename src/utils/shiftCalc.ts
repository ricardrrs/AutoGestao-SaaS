/** Cálculos de horas com base no turno */

export type ShiftLike = {
  entryTime?: string;
  exitTime?: string;
  breakMinutes?: number;
  overtimePercent?: number;
  weekendPercent?: number;
  holidayPercent?: number;
  nightPercent?: number;
  nightStart?: string;
  nightEnd?: string;
  name?: string;
};

function parseHM(hm?: string): number | null {
  if (!hm || typeof hm !== 'string') return null;
  const m = hm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/** Extrai HH:MM de um texto de turno (ex: "Integral · 07:30 - 17:30") */
export function parseShiftTimes(label?: string): { entryTime?: string; exitTime?: string } {
  if (!label || typeof label !== 'string') return {};
  const matches = label.match(/(\d{1,2}:\d{2})/g);
  if (!matches || matches.length === 0) return {};
  if (matches.length === 1) return { entryTime: matches[0] };
  return { entryTime: matches[0], exitTime: matches[matches.length - 1] };
}

/** minutos trabalhados entre entrada e saída (cruza meia-noite) */
export function workedMinutes(entry?: string, exit?: string, breakMinutes = 0): number {
  const a = parseHM(entry);
  const b = parseHM(exit);
  if (a == null || b == null) return 0;
  let diff = b - a;
  if (diff <= 0) diff += 24 * 60;
  return Math.max(0, diff - (Number(breakMinutes) || 0));
}

export function isWeekendDate(dateStr?: string): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr.includes('T') ? dateStr : dateStr + 'T12:00:00');
  if (Number.isNaN(d.getTime())) return false;
  const day = d.getDay();
  return day === 0 || day === 6;
}

/**
 * Horas Normais do turno = saída − entrada − intervalo
 */
export function shiftNormalHours(shift?: ShiftLike | null): number {
  if (!shift) return 8;
  const mins = workedMinutes(shift.entryTime || '07:30', shift.exitTime || '17:30', shift.breakMinutes ?? 60);
  return Math.round((mins / 60) * 100) / 100;
}

/** Minutos noturnos entre entry e exit no intervalo nightStart-nightEnd */
export function nightMinutesInRange(
  entry?: string,
  exit?: string,
  nightStart = '22:00',
  nightEnd = '05:00',
): number {
  const a = parseHM(entry);
  const b = parseHM(exit);
  const ns = parseHM(nightStart);
  const ne = parseHM(nightEnd);
  if (a == null || b == null || ns == null || ne == null) return 0;
  let start = a;
  let end = b;
  if (end <= start) end += 24 * 60;
  const windows: [number, number][] = [];
  if (ne <= ns) {
    windows.push([ns, ns + (24 * 60 - ns) + ne]);
    windows.push([ns - 24 * 60, ne]);
  } else {
    windows.push([ns, ne]);
  }
  let total = 0;
  for (const [ws, we] of windows) {
    const lo = Math.max(start, ws);
    const hi = Math.min(end, we);
    if (hi > lo) total += hi - lo;
  }
  return total;
}

export type HourBreakdown = {
  normalHours: number;
  extraHours50: number;
  extraHours100: number;
  nightHours: number;
  totalHours: number;
  isWeekend: boolean;
  isHoliday: boolean;
};

/**
 * Regras (DHT / RDO):
 * - Horas Normais = total de horas do turno (saída−entrada−intervalo do turno cadastrado)
 * - Extra após H.N. = se (saída−entrada−intervalo da jornada) > Horas Normais
 *   então jornada − Horas Normais (dia útil)
 * - Extra fim de semana e feriados = saída−entrada−intervalo (jornada inteira)
 *
 * Obs.: no dia útil, a H.N. apontada fica limitada às horas do turno;
 * o excedente vai para extraHours50. Em FS/feriado, tudo vai para extraHours100.
 */
export function calcHoursFromShift(opts: {
  entryTime?: string;
  exitTime?: string;
  breakMinutes?: number;
  date?: string;
  isHoliday?: boolean;
  shift?: ShiftLike | null;
}): HourBreakdown {
  const shift = opts.shift || {};
  const entry = opts.entryTime || shift.entryTime || '07:30';
  const exit = opts.exitTime || shift.exitTime || '17:30';
  const brk = opts.breakMinutes ?? shift.breakMinutes ?? 60;

  // Jornada informada (pode diferir do turno)
  const workedMins = workedMinutes(entry, exit, brk);
  const workedHours = Math.round((workedMins / 60) * 100) / 100;

  // Horas normais do turno cadastrado
  const shiftNorm = shiftNormalHours({
    entryTime: shift.entryTime || '07:30',
    exitTime: shift.exitTime || '17:30',
    breakMinutes: shift.breakMinutes ?? 60,
  });

  const weekend = isWeekendDate(opts.date);
  const holiday = !!opts.isHoliday;

  const nMins = nightMinutesInRange(
    entry,
    exit,
    shift.nightStart || '22:00',
    shift.nightEnd || '05:00',
  );
  const nightHours = Math.round((nMins / 60) * 100) / 100;

  // FS / feriado: jornada inteira = extra 100%
  if (holiday || weekend) {
    return {
      normalHours: 0,
      extraHours50: 0,
      extraHours100: workedHours,
      nightHours,
      totalHours: workedHours,
      isWeekend: weekend,
      isHoliday: holiday,
    };
  }

  // Dia útil:
  // H.N. = min(jornada, horas do turno)
  // Extra após = max(0, jornada − horas do turno)
  const normalHours = Math.min(workedHours, shiftNorm);
  const extraHours50 = Math.max(0, Math.round((workedHours - shiftNorm) * 100) / 100);

  return {
    normalHours: Math.round(normalHours * 100) / 100,
    extraHours50,
    extraHours100: 0,
    nightHours,
    totalHours: workedHours,
    isWeekend: false,
    isHoliday: false,
  };
}

export function calcAmount(opts: {
  normalHours: number;
  extraHours50: number;
  extraHours100: number;
  nightHours?: number;
  hourlyRate: number;
  overtimePercent?: number;
  weekendPercent?: number;
  holidayPercent?: number;
  nightPercent?: number;
  isHoliday?: boolean;
}): number {
  const rate = Number(opts.hourlyRate) || 0;
  const ot = (Number(opts.overtimePercent) || 50) / 100;
  const we = (Number(opts.weekendPercent) || 100) / 100;
  const ho = (Number(opts.holidayPercent) || 100) / 100;
  const ni = (Number(opts.nightPercent) || 20) / 100;
  const extra100Mult = opts.isHoliday ? 1 + ho : 1 + we;
  const amt =
    opts.normalHours * rate +
    opts.extraHours50 * rate * (1 + ot) +
    opts.extraHours100 * rate * extra100Mult +
    (Number(opts.nightHours) || 0) * rate * ni;
  return Math.round(amt * 100) / 100;
}

export function formatShiftLabel(shift?: ShiftLike | null): string {
  if (!shift) return '07:30 - 17:30';
  const hrs = shiftNormalHours(shift);
  const name = shift.name ? `${shift.name} · ` : '';
  return `${name}${shift.entryTime || '07:30'} - ${shift.exitTime || '17:30'} (${hrs}h)`;
}

export const DEFAULT_SHIFT: ShiftLike = {
  name: 'Padrão',
  entryTime: '07:30',
  exitTime: '17:30',
  breakMinutes: 60,
  overtimePercent: 50,
  weekendPercent: 100,
  holidayPercent: 100,
  nightPercent: 20,
  nightStart: '22:00',
  nightEnd: '05:00',
};
