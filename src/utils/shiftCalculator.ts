export type ScalePresetId = '5x2' | '6x1' | '12x36' | 'custom';

export interface ScalePreset {
  id: ScalePresetId;
  label: string;
  shortLabel: string;
  jornada: string;
  intrajornada: string;
  limiteMax: string;
  interjornadaHours: number;
  dsrHours: number;
  description: string;
}

export const SCALE_PRESETS: ScalePreset[] = [
  {
    id: '5x2',
    label: 'Escala 5 × 2',
    shortLabel: '5 × 2',
    jornada: '08:24',
    intrajornada: '01:00',
    limiteMax: '10:00',
    interjornadaHours: 11,
    dsrHours: 35,
    description: '42h semanais com 8h24 diárias e 2 dias de folga.',
  },
  {
    id: '6x1',
    label: 'Escala 6 × 1',
    shortLabel: '6 × 1',
    jornada: '07:20',
    intrajornada: '01:00',
    limiteMax: '09:20',
    interjornadaHours: 11,
    dsrHours: 35,
    description: '44h semanais com 7h20 diárias e 1 folga semanal.',
  },
  {
    id: '12x36',
    label: 'Escala 12 × 36',
    shortLabel: '12 × 36',
    jornada: '12:00',
    intrajornada: '01:00',
    limiteMax: '12:00',
    interjornadaHours: 36,
    dsrHours: 36,
    description: '12h de trabalho por 36h de descanso contínuo.',
  },
  {
    id: 'custom',
    label: 'Personalizada',
    shortLabel: 'Custom',
    jornada: '08:00',
    intrajornada: '01:00',
    limiteMax: '10:00',
    interjornadaHours: 11,
    dsrHours: 35,
    description: 'Ajuste livre de jornada, intervalo e descansos.',
  },
];

export const JORNADA_QUICK_OPTIONS = ['08:24', '08:00', '07:20', '06:00'] as const;
export const INTERVALO_QUICK_OPTIONS = ['00:15', '00:30', '01:00', '02:00'] as const;

export interface ShiftConfig {
  scaleId: ScalePresetId;
  jornada: string; // e.g. "08:24"
  intrajornada: string; // e.g. "01:00"
  limiteMax: string; // e.g. "10:00"
  interjornadaHours: number; // default 11
  dsrHours: number; // default 35
}

export interface ShiftCalculation {
  entryDate: Date;
  expectedExit: Date;
  maxLimitExit: Date;
  referenceExit: Date;
  isUsingActualExit: boolean;
  actualExitDate: Date | null;
  actualWorkedMinutes: number | null;
  overtimeMinutes: number | null;
  exceedsLimit: boolean;
  interjornadaReturn: Date;
  dsrReturn: Date;
  jornadaMinutes: number;
  intrajornadaMinutes: number;
  limiteMaxMinutes: number;
  totalSpanMinutes: number;
  interjornadaMinutes: number;
  dsrMinutes: number;
}

export interface ShiftHistoryRecord {
  id: string;
  savedAt: string;
  scaleLabel: string;
  entryDateStr: string;
  entryTimeStr: string;
  actualExitTimeStr: string;
  jornada: string;
  intrajornada: string;
  limiteMax: string;
  interjornadaHours: number;
  dsrHours: number;
  expectedExitFormatted: string;
  expectedExitDateBR: string;
  interjornadaFormatted: string;
  dsrFormatted: string;
  exceedsLimit: boolean;
}

const WEEKDAYS_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

const WEEKDAYS_SHORT_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/**
 * Parses duration strings like "8:24", "08:24", "8h24", "8h", "08:00".
 * Returns total minutes, or null if invalid.
 */
export function parseDurationMinutes(raw: string): number | null {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return null;

  // Matches HH:MM or H:MM
  const colonMatch = cleaned.match(/^(\d{1,2}):(\d{1,2})$/);
  if (colonMatch) {
    const h = Number(colonMatch[1]);
    const m = Number(colonMatch[2]);
    if (h >= 0 && h <= 24 && m >= 0 && m <= 59) {
      return h * 60 + m;
    }
    return null;
  }

  // Matches 8h24, 8h24m, 8h, 8h 24
  const hMatch = cleaned.match(/^(\d{1,2})\s*h\s*(\d{1,2})?\s*m?$/);
  if (hMatch) {
    const h = Number(hMatch[1]);
    const m = hMatch[2] ? Number(hMatch[2]) : 0;
    if (h >= 0 && h <= 24 && m >= 0 && m <= 59) {
      return h * 60 + m;
    }
    return null;
  }

  // Matches plain minutes like 60m
  const minMatch = cleaned.match(/^(\d{1,3})\s*m$/);
  if (minMatch) {
    const m = Number(minMatch[1]);
    if (m >= 0 && m <= 1440) return m;
  }

  return null;
}

export function formatMinutesAsHHMM(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatMinutesCompact(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h${String(m).padStart(2, '0')}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTimeHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

/**
 * Safely parses local date (YYYY-MM-DD) and time (HH:MM) without UTC shift.
 * Crucial for iOS Safari reliability.
 */
export function parseLocalDateTime(dateStr: string, timeStr: string): Date | null {
  if (!dateStr || !timeStr) return null;
  const dateParts = dateStr.split('-').map(Number);
  const timeParts = timeStr.split(':').map(Number);
  if (dateParts.length !== 3 || timeParts.length < 2) return null;

  const [year, month, day] = dateParts;
  const [hour, minute] = timeParts;
  if (
    Number.isNaN(year) ||
    Number.isNaN(month) ||
    Number.isNaN(day) ||
    Number.isNaN(hour) ||
    Number.isNaN(minute)
  ) {
    return null;
  }

  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

export function formatTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function formatDateBR(date: Date): string {
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

export function formatWeekdayAndDate(date: Date): string {
  return `${WEEKDAYS_PT[date.getDay()]}, ${formatDateBR(date)}`;
}

export function formatShortWeekdayAndDate(date: Date): string {
  return `${WEEKDAYS_SHORT_PT[date.getDay()]}, ${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function getCalendarDayDiff(base: Date, target: Date): number {
  const b = new Date(base.getFullYear(), base.getMonth(), base.getDate()).getTime();
  const t = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  return Math.round((t - b) / (24 * 60 * 60 * 1000));
}

export function formatDayOffset(base: Date, target: Date): string | null {
  const diff = getCalendarDayDiff(base, target);
  if (diff <= 0) return null;
  return diff === 1 ? '+1 dia' : `+${diff} dias`;
}

export function calculateShift(
  entryDateStr: string,
  entryTimeStr: string,
  config: ShiftConfig,
  actualExitTimeStr?: string,
): ShiftCalculation | null {
  const entryDate = parseLocalDateTime(entryDateStr, entryTimeStr);
  if (!entryDate) return null;

  const jornadaMinutes = parseDurationMinutes(config.jornada);
  const intrajornadaMinutes = parseDurationMinutes(config.intrajornada);
  const limiteMaxMinutes = parseDurationMinutes(config.limiteMax);

  if (jornadaMinutes === null || intrajornadaMinutes === null || limiteMaxMinutes === null) {
    return null;
  }

  const effectiveLimitMinutes = Math.max(limiteMaxMinutes, jornadaMinutes);
  const totalSpanMinutes = jornadaMinutes + intrajornadaMinutes;
  const maxSpanMinutes = effectiveLimitMinutes + intrajornadaMinutes;

  const expectedExit = addMinutes(entryDate, totalSpanMinutes);
  const maxLimitExit = addMinutes(entryDate, maxSpanMinutes);

  let actualExitDate: Date | null = null;
  let actualWorkedMinutes: number | null = null;
  let overtimeMinutes: number | null = null;
  let exceedsLimit = false;

  if (actualExitTimeStr && actualExitTimeStr.trim()) {
    const candidate = parseLocalDateTime(entryDateStr, actualExitTimeStr);
    if (candidate) {
      // Handle overnight shift crossover (if actual exit clock time < entry clock time)
      if (candidate.getTime() <= entryDate.getTime()) {
        candidate.setDate(candidate.getDate() + 1);
      }
      actualExitDate = candidate;
      const spanMin = Math.round((candidate.getTime() - entryDate.getTime()) / 60000);
      actualWorkedMinutes = Math.max(0, spanMin - intrajornadaMinutes);
      overtimeMinutes = actualWorkedMinutes - jornadaMinutes;
      exceedsLimit = actualWorkedMinutes > effectiveLimitMinutes;
    }
  }

  const referenceExit = actualExitDate ?? expectedExit;
  const interjornadaMinutes = Math.max(0, Math.round(config.interjornadaHours * 60));
  const dsrMinutes = Math.max(0, Math.round(config.dsrHours * 60));

  const interjornadaReturn = addMinutes(referenceExit, interjornadaMinutes);
  const dsrReturn = addMinutes(referenceExit, dsrMinutes);

  return {
    entryDate,
    expectedExit,
    maxLimitExit,
    referenceExit,
    isUsingActualExit: actualExitDate !== null,
    actualExitDate,
    actualWorkedMinutes,
    overtimeMinutes,
    exceedsLimit,
    interjornadaReturn,
    dsrReturn,
    jornadaMinutes,
    intrajornadaMinutes,
    limiteMaxMinutes: effectiveLimitMinutes,
    totalSpanMinutes,
    interjornadaMinutes,
    dsrMinutes,
  };
}

export function buildSummaryText(calc: ShiftCalculation, scaleLabel: string): string {
  const lines = [
    `TecSoluções · Gestão de Jornada (${scaleLabel})`,
    `Entrada: ${formatTime(calc.entryDate)} (${formatDateBR(calc.entryDate)})`,
    `Jornada: ${formatMinutesCompact(calc.jornadaMinutes)} | Intrajornada: ${formatMinutesCompact(calc.intrajornadaMinutes)}`,
    `Saída prevista: ${formatTime(calc.expectedExit)} (${formatWeekdayAndDate(calc.expectedExit)})`,
    `Limite máximo (${formatMinutesCompact(calc.limiteMaxMinutes)}): ${formatTime(calc.maxLimitExit)} (${formatDateBR(calc.maxLimitExit)})`,
  ];

  if (calc.isUsingActualExit && calc.actualExitDate) {
    lines.push(
      `Saída real informada: ${formatTime(calc.actualExitDate)} (${formatDateBR(calc.actualExitDate)})`,
    );
  }

  lines.push(
    `Retorno após Interjornada (${formatMinutesCompact(calc.interjornadaMinutes)}): ${formatTime(calc.interjornadaReturn)} (${formatWeekdayAndDate(calc.interjornadaReturn)})`,
    `Retorno após DSR (${formatMinutesCompact(calc.dsrMinutes)}): ${formatTime(calc.dsrReturn)} (${formatWeekdayAndDate(calc.dsrReturn)})`,
  );

  return lines.join('\n');
}

export function formatTimeRemaining(target: Date, now: Date): string {
  const diffMin = Math.round((target.getTime() - now.getTime()) / 60000);
  const absMin = Math.abs(diffMin);
  const h = Math.floor(absMin / 60);
  const m = absMin % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h}h`;
  return `${h}h${String(m).padStart(2, '0')}`;
}

function toICSDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  );
}

/**
 * Generates and downloads an .ics calendar event for iPhone / Android / Desktop.
 */
export function downloadICS(title: string, description: string, startDate: Date, filename: string): void {
  const endDate = addMinutes(startDate, 15);
  const dtStamp = toICSDate(new Date());
  const uid = `${Date.now()}@tecsolucoes-jornada`;
  const esc = (s: string) => s.replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TecSolucoes//Gestao de Jornada//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${toICSDate(startDate)}`,
    `DTEND:${toICSDate(endDate)}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(description)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT10M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], {type: 'text/calendar;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
