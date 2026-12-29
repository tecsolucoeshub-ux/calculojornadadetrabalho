import {
  AlertTriangle,
  BookmarkPlus,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Moon,
  RotateCcw,
  Share2,
  Sun,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {ShiftHistory} from './components/ShiftHistory';
import {ShiftTimeline} from './components/ShiftTimeline';
import {TecLogo} from './components/TecLogo';
import {useTheme} from './hooks/useTheme';
import {
  buildSummaryText,
  calculateShift,
  downloadICS,
  formatDateBR,
  formatDayOffset,
  formatMinutesAsHHMM,
  formatMinutesCompact,
  formatTime,
  formatTimeRemaining,
  formatWeekdayAndDate,
  getCurrentTimeHHMM,
  getTodayISO,
  INTERVALO_QUICK_OPTIONS,
  JORNADA_QUICK_OPTIONS,
  parseDurationMinutes,
  SCALE_PRESETS,
  type ScalePresetId,
  type ShiftConfig,
  type ShiftHistoryRecord,
} from './utils/shiftCalculator';

const STORAGE_STATE_KEY = 'tecsolucoes-jornada-state-v1';
const STORAGE_HISTORY_KEY = 'tecsolucoes-jornada-history-v1';

interface PersistedState {
  entryDate: string;
  entryTime: string;
  actualExitTime: string;
  config: ShiftConfig;
}

const DEFAULT_CONFIG: ShiftConfig = {
  scaleId: '5x2',
  jornada: '08:24',
  intrajornada: '01:00',
  limiteMax: '10:00',
  interjornadaHours: 11,
  dsrHours: 35,
};

function loadInitialState(): PersistedState {
  const fallback: PersistedState = {
    entryDate: getTodayISO(),
    entryTime: '',
    actualExitTime: '',
    config: DEFAULT_CONFIG,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_STATE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      entryDate: parsed.entryDate || getTodayISO(),
      entryTime: typeof parsed.entryTime === 'string' ? parsed.entryTime : '',
      actualExitTime: typeof parsed.actualExitTime === 'string' ? parsed.actualExitTime : '',
      config: {
        ...DEFAULT_CONFIG,
        ...(parsed.config || {}),
      },
    };
  } catch {
    return fallback;
  }
}

function loadInitialHistory(): ShiftHistoryRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const {theme, toggleTheme} = useTheme();
  const initial = useMemo(() => loadInitialState(), []);

  const [entryDate, setEntryDate] = useState<string>(initial.entryDate);
  const [entryTime, setEntryTime] = useState<string>(initial.entryTime);
  const [actualExitTime, setActualExitTime] = useState<string>(initial.actualExitTime);
  const [config, setConfig] = useState<ShiftConfig>(initial.config);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [history, setHistory] = useState<ShiftHistoryRecord[]>(() => loadInitialHistory());
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());

  // Persist current inputs and config locally
  useEffect(() => {
    try {
      const payload: PersistedState = {
        entryDate,
        entryTime,
        actualExitTime,
        config,
      };
      window.localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [entryDate, entryTime, actualExitTime, config]);

  // Persist history records locally
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota issues
    }
  }, [history]);

  // Refresh live countdown every 30s
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const currentScale = useMemo(
    () => SCALE_PRESETS.find((p) => p.id === config.scaleId) || SCALE_PRESETS[0],
    [config.scaleId],
  );

  const jornadaMinutes = parseDurationMinutes(config.jornada);
  const intrajornadaMinutes = parseDurationMinutes(config.intrajornada);
  const limiteMaxMinutes = parseDurationMinutes(config.limiteMax);

  const hasJornadaError = config.jornada.trim() !== '' && jornadaMinutes === null;
  const hasIntrajornadaError =
    config.intrajornada.trim() !== '' && intrajornadaMinutes === null;
  const hasLimiteError = config.limiteMax.trim() !== '' && limiteMaxMinutes === null;

  const calculation = useMemo(
    () => calculateShift(entryDate, entryTime, config, actualExitTime),
    [entryDate, entryTime, config, actualExitTime],
  );

  const liveStatusText = useMemo(() => {
    if (!calculation) return null;
    const nowMs = now.getTime();
    const entryMs = calculation.entryDate.getTime();
    const exitMs = calculation.referenceExit.getTime();
    const interMs = calculation.interjornadaReturn.getTime();

    if (nowMs < entryMs) {
      return `Início em ${formatTimeRemaining(calculation.entryDate, now)}`;
    }
    if (nowMs >= entryMs && nowMs < exitMs) {
      return calculation.isUsingActualExit
        ? null
        : `Restam ${formatTimeRemaining(calculation.referenceExit, now)} para a saída prevista`;
    }
    if (nowMs >= exitMs && nowMs < interMs) {
      return `Interjornada em andamento · retorno em ${formatTimeRemaining(calculation.interjornadaReturn, now)}`;
    }
    return null;
  }, [calculation, now]);

  const handleScaleChange = (scaleId: ScalePresetId) => {
    const preset = SCALE_PRESETS.find((p) => p.id === scaleId);
    if (!preset) return;
    if (scaleId === 'custom') {
      setConfig((prev) => ({...prev, scaleId: 'custom'}));
      setShowAdvanced(true);
      return;
    }
    setConfig({
      scaleId: preset.id,
      jornada: preset.jornada,
      intrajornada: preset.intrajornada,
      limiteMax: preset.limiteMax,
      interjornadaHours: preset.interjornadaHours,
      dsrHours: preset.dsrHours,
    });
  };

  const handleCustomConfigUpdate = (patch: Partial<ShiftConfig>) => {
    setConfig((prev) => {
      const next = {...prev, ...patch};
      // Automatically keep 10h-style max limit coherent if user picks a standard shift
      if (patch.jornada && prev.scaleId !== 'custom') {
        const jMin = parseDurationMinutes(patch.jornada);
        if (jMin !== null && jMin <= 480) {
          next.limiteMax = '10:00';
        } else if (jMin !== null && jMin > 480 && jMin <= 504) {
          next.limiteMax = '10:00';
        }
      }
      return next;
    });
  };

  const handleBlurDuration = (
    field: 'jornada' | 'intrajornada' | 'limiteMax',
    value: string,
  ) => {
    const mins = parseDurationMinutes(value);
    if (mins !== null) {
      setConfig((prev) => ({...prev, [field]: formatMinutesAsHHMM(mins)}));
    }
  };

  const handleSetNow = () => {
    setEntryDate(getTodayISO());
    setEntryTime(getCurrentTimeHHMM());
  };

  const handleClearTime = () => {
    setEntryTime('');
    setActualExitTime('');
  };

  const triggerCopy = async (text: string, targetKey: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedTarget(targetKey);
    window.setTimeout(() => {
      setCopiedTarget((current) => (current === targetKey ? null : current));
    }, 2000);
  };

  const handleSaveRecord = () => {
    if (!calculation) return;
    const record: ShiftHistoryRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      savedAt: new Date().toISOString(),
      scaleLabel: currentScale.shortLabel,
      entryDateStr: entryDate,
      entryTimeStr: entryTime,
      actualExitTimeStr: calculation.isUsingActualExit ? actualExitTime : '',
      jornada: formatMinutesAsHHMM(calculation.jornadaMinutes),
      intrajornada: formatMinutesAsHHMM(calculation.intrajornadaMinutes),
      limiteMax: formatMinutesAsHHMM(calculation.limiteMaxMinutes),
      interjornadaHours: config.interjornadaHours,
      dsrHours: config.dsrHours,
      expectedExitFormatted: formatTime(calculation.expectedExit),
      expectedExitDateBR: formatDateBR(calculation.expectedExit),
      interjornadaFormatted: `${formatTime(calculation.interjornadaReturn)} (${formatDateBR(calculation.interjornadaReturn)})`,
      dsrFormatted: `${formatTime(calculation.dsrReturn)} (${formatDateBR(calculation.dsrReturn)})`,
      exceedsLimit: calculation.exceedsLimit,
    };
    setHistory((prev) => [record, ...prev].slice(0, 30));
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleLoadRecord = (rec: ShiftHistoryRecord) => {
    setEntryDate(rec.entryDateStr);
    setEntryTime(rec.entryTimeStr);
    setActualExitTime(rec.actualExitTimeStr);
    setConfig((prev) => ({
      ...prev,
      jornada: rec.jornada,
      intrajornada: rec.intrajornada,
      limiteMax: rec.limiteMax,
      interjornadaHours: rec.interjornadaHours,
      dsrHours: rec.dsrHours,
    }));
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleDeleteRecord = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const jornadaLabel =
    jornadaMinutes !== null ? formatMinutesCompact(jornadaMinutes) : config.jornada;
  const intrajornadaLabel =
    intrajornadaMinutes !== null ? formatMinutesCompact(intrajornadaMinutes) : config.intrajornada;
  const limiteLabel =
    limiteMaxMinutes !== null ? formatMinutesCompact(limiteMaxMinutes) : config.limiteMax;
  const totalSpanLabel =
    jornadaMinutes !== null && intrajornadaMinutes !== null
      ? formatMinutesCompact(jornadaMinutes + intrajornadaMinutes)
      : '--';

  const expectedExitOffset = calculation
    ? formatDayOffset(calculation.entryDate, calculation.expectedExit)
    : null;
  const maxLimitOffset = calculation
    ? formatDayOffset(calculation.entryDate, calculation.maxLimitExit)
    : null;
  const interOffset = calculation
    ? formatDayOffset(calculation.entryDate, calculation.interjornadaReturn)
    : null;
  const dsrOffset = calculation
    ? formatDayOffset(calculation.entryDate, calculation.dsrReturn)
    : null;

  return (
    <div className="min-h-dvh tec-circuit-bg pb-safe">
      {/* Top Bar — clean single-row, 3-zone rhythm */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#F1F5FD]/88 backdrop-blur-md dark:border-white/10 dark:bg-[#0B132B]/88">
        <div className="mx-auto flex h-14 sm:h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="#topo"
            className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#00E5FF] rounded-lg"
            aria-label="MBRF - Gestão de jornada"
          >
            <TecLogo />
          </a>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0B132B] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF] dark:border-white/10 dark:bg-[#111B3A] dark:text-[#F4F7F6] dark:hover:bg-[#162347] cursor-pointer"
              aria-label={theme === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
              title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[#FF6B00]" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-[#0A2B96]" aria-hidden="true" />
              )}
            </button>
            <PWAInstallButton />
          </div>
        </div>
      </header>

      <main id="topo" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
        {/* Hero Header & Schedule Selector */}
        <section className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1
              className="text-3xl font-extrabold tracking-tight text-[#0B132B] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.08] dark:text-[#F4F7F6]"
              style={{textWrap: 'balance'}}
            >
              Gestão de jornada e descansos
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-[#9FB0C7]">
              Informe a data, o horário de entrada e a carga horária. Os cálculos de saída,
              interjornada e DSR são atualizados automaticamente em qualquer dispositivo.
            </p>
          </div>

          {/* Interactive Scale Segmented Control */}
          <div
            className="flex flex-wrap items-center gap-1 rounded-xl bg-white p-1 border border-slate-200/80 shadow-sm dark:bg-[#111B3A] dark:border-white/10 dark:shadow-none shrink-0"
            role="group"
            aria-label="Selecionar escala de trabalho"
          >
            {SCALE_PRESETS.map((preset) => {
              const active = config.scaleId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleScaleChange(preset.id)}
                  className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0B132B] text-[#F4F7F6] dark:bg-[#00E5FF] dark:text-[#0B132B]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B132B] dark:text-[#9FB0C7] dark:hover:bg-white/5 dark:hover:text-[#F4F7F6]'
                  }`}
                >
                  {preset.id === 'custom' ? preset.shortLabel : `Escala ${preset.shortLabel}`}
                </button>
              );
            })}
          </div>
        </section>

        {/* Core 2x2 Grid — Directly inspired by the reference image model */}
        <section className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6 items-stretch">
          {/* CARD 01 · Registro de entrada */}
          <article className="flex flex-col justify-between rounded-2xl bg-white p-5 sm:p-7 shadow-sm border border-slate-200/80 dark:bg-[#111B3A] dark:border-white/10 dark:shadow-none">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0A2B96] dark:text-[#00E5FF]">
                01 · Registro de entrada
              </h2>

              {/* Date & Entry Time */}
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="entry-date"
                    className="block text-sm font-semibold text-[#0B132B] dark:text-[#F4F7F6]"
                  >
                    Data da entrada
                  </label>
                  <input
                    id="entry-date"
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 font-mono text-base font-medium text-[#0B132B] transition-colors focus:border-[#00E5FF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/30 dark:border-white/15 dark:bg-[#0B132B]/70 dark:text-[#F4F7F6] tnum"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="entry-time"
                      className="block text-sm font-semibold text-[#0B132B] dark:text-[#F4F7F6]"
                    >
                      Horário de entrada
                    </label>
                    <button
                      type="button"
                      onClick={handleSetNow}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold text-[#007B94] transition-colors hover:bg-[#00E5FF]/15 dark:text-[#00E5FF] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      Agora
                    </button>
                  </div>
                  <input
                    id="entry-time"
                    type="time"
                    value={entryTime}
                    onChange={(e) => setEntryTime(e.target.value)}
                    className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 font-mono text-base font-semibold text-[#0B132B] transition-colors focus:border-[#00E5FF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/30 dark:border-white/15 dark:bg-[#0B132B]/70 dark:text-[#F4F7F6] tnum"
                  />
                </div>
              </div>

              {/* Jornada & Intrajornada Inputs */}
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="shift-duration"
                    className="block text-sm font-semibold text-[#0B132B] dark:text-[#F4F7F6]"
                  >
                    Jornada diária (ex.: 8:24)
                  </label>
                  <input
                    id="shift-duration"
                    type="text"
                    inputMode="numeric"
                    placeholder="08:24"
                    value={config.jornada}
                    onChange={(e) => handleCustomConfigUpdate({jornada: e.target.value})}
                    onBlur={(e) => handleBlurDuration('jornada', e.target.value)}
                    aria-invalid={hasJornadaError}
                    className={`mt-1.5 min-h-[48px] w-full rounded-xl border px-3.5 font-mono text-base font-semibold text-[#0B132B] transition-colors focus:outline-none focus:ring-2 dark:bg-[#0B132B]/70 dark:text-[#F4F7F6] tnum ${
                      hasJornadaError
                        ? 'border-[#FF6B00] bg-[#FF6B00]/5 focus:border-[#FF6B00] focus:ring-[#FF6B00]/30'
                        : 'border-slate-300 bg-slate-50/70 focus:border-[#00E5FF] focus:ring-[#00E5FF]/30 dark:border-white/15'
                    }`}
                  />
                  {hasJornadaError && (
                    <p className="mt-1 text-xs font-medium text-[#D95900] dark:text-[#FF8A33]">
                      Use o formato HH:MM (ex.: 08:24)
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {JORNADA_QUICK_OPTIONS.map((opt) => {
                      const active =
                        parseDurationMinutes(config.jornada) === parseDurationMinutes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleCustomConfigUpdate({jornada: opt})}
                          className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer tnum ${
                            active
                              ? 'bg-[#0A2B96] text-white dark:bg-[#00E5FF] dark:text-[#0B132B]'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#0B132B] dark:text-[#9FB0C7] dark:hover:bg-white/10'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="intra-duration"
                    className="block text-sm font-semibold text-[#0B132B] dark:text-[#F4F7F6]"
                  >
                    Intervalo intrajornada
                  </label>
                  <input
                    id="intra-duration"
                    type="text"
                    inputMode="numeric"
                    placeholder="01:00"
                    value={config.intrajornada}
                    onChange={(e) => handleCustomConfigUpdate({intrajornada: e.target.value})}
                    onBlur={(e) => handleBlurDuration('intrajornada', e.target.value)}
                    aria-invalid={hasIntrajornadaError}
                    className={`mt-1.5 min-h-[48px] w-full rounded-xl border px-3.5 font-mono text-base font-semibold text-[#0B132B] transition-colors focus:outline-none focus:ring-2 dark:bg-[#0B132B]/70 dark:text-[#F4F7F6] tnum ${
                      hasIntrajornadaError
                        ? 'border-[#FF6B00] bg-[#FF6B00]/5 focus:border-[#FF6B00] focus:ring-[#FF6B00]/30'
                        : 'border-slate-300 bg-slate-50/70 focus:border-[#00E5FF] focus:ring-[#00E5FF]/30 dark:border-white/15'
                    }`}
                  />
                  {hasIntrajornadaError && (
                    <p className="mt-1 text-xs font-medium text-[#D95900] dark:text-[#FF8A33]">
                      Use o formato HH:MM (ex.: 01:00)
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {INTERVALO_QUICK_OPTIONS.map((opt) => {
                      const active =
                        parseDurationMinutes(config.intrajornada) === parseDurationMinutes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleCustomConfigUpdate({intrajornada: opt})}
                          className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer tnum ${
                            active
                              ? 'bg-[#0A2B96] text-white dark:bg-[#00E5FF] dark:text-[#0B132B]'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#0B132B] dark:text-[#9FB0C7] dark:hover:bg-white/10'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Collapsible Advanced Settings (Actual Exit, Max Limit, Interjornada, DSR) */}
              <div className="mt-5 border-t border-slate-100 pt-4 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="flex min-h-[40px] w-full items-center justify-between text-left text-xs font-semibold text-slate-600 transition-colors hover:text-[#0B132B] dark:text-[#9FB0C7] dark:hover:text-[#F4F7F6] cursor-pointer"
                  aria-expanded={showAdvanced}
                >
                  <span>Saída real e ajustes avançados de descanso</span>
                  {showAdvanced ? (
                    <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                </button>

                {showAdvanced && (
                  <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="actual-exit"
                        className="block text-xs font-semibold text-slate-700 dark:text-[#D1DCEB]"
                      >
                        Saída real (opcional)
                      </label>
                      <input
                        id="actual-exit"
                        type="time"
                        value={actualExitTime}
                        onChange={(e) => setActualExitTime(e.target.value)}
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3 font-mono text-sm font-medium text-[#0B132B] focus:border-[#00E5FF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/30 dark:border-white/15 dark:bg-[#0B132B]/70 dark:text-[#F4F7F6] tnum"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="max-limit"
                        className="block text-xs font-semibold text-slate-700 dark:text-[#D1DCEB]"
                      >
                        Limite máximo trabalhado
                      </label>
                      <input
                        id="max-limit"
                        type="text"
                        inputMode="numeric"
                        placeholder="10:00"
                        value={config.limiteMax}
                        onChange={(e) => handleCustomConfigUpdate({limiteMax: e.target.value})}
                        onBlur={(e) => handleBlurDuration('limiteMax', e.target.value)}
                        aria-invalid={hasLimiteError}
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3 font-mono text-sm font-medium text-[#0B132B] focus:border-[#00E5FF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/30 dark:border-white/15 dark:bg-[#0B132B]/70 dark:text-[#F4F7F6] tnum"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="inter-hours"
                        className="block text-xs font-semibold text-slate-700 dark:text-[#D1DCEB]"
                      >
                        Interjornada (horas)
                      </label>
                      <input
                        id="inter-hours"
                        type="number"
                        min={1}
                        max={48}
                        step={0.5}
                        value={config.interjornadaHours}
                        onChange={(e) =>
                          handleCustomConfigUpdate({
                            interjornadaHours: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3 font-mono text-sm font-medium text-[#0B132B] focus:border-[#00E5FF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/30 dark:border-white/15 dark:bg-[#0B132B]/70 dark:text-[#F4F7F6] tnum"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="dsr-hours"
                        className="block text-xs font-semibold text-slate-700 dark:text-[#D1DCEB]"
                      >
                        DSR remunerado (horas)
                      </label>
                      <input
                        id="dsr-hours"
                        type="number"
                        min={1}
                        max={96}
                        step={0.5}
                        value={config.dsrHours}
                        onChange={(e) =>
                          handleCustomConfigUpdate({
                            dsrHours: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3 font-mono text-sm font-medium text-[#0B132B] focus:border-[#00E5FF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/30 dark:border-white/15 dark:bg-[#0B132B]/70 dark:text-[#F4F7F6] tnum"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Card 01 Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleClearTime}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-[#0A2B96] transition-colors hover:bg-slate-200 dark:bg-[#0B132B] dark:text-[#F4F7F6] dark:hover:bg-[#192852] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Limpar horário
              </button>

              {calculation && (
                <button
                  type="button"
                  onClick={handleSaveRecord}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0B132B] transition-colors hover:bg-slate-50 dark:border-white/15 dark:bg-transparent dark:text-[#00E5FF] dark:hover:bg-[#00E5FF]/10 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {savedNotice ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Salvo no histórico
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
                      Salvar registro
                    </>
                  )}
                </button>
              )}
            </div>
          </article>

          {/* CARD 02 · Saída prevista (Primary Focal Card) */}
          <article className="flex flex-col justify-between rounded-2xl bg-[#0A2B96] p-5 sm:p-7 text-[#F4F7F6] shadow-md dark:bg-gradient-to-br dark:from-[#122559] dark:via-[#0F1E49] dark:to-[#0B1533] dark:border dark:border-[#00E5FF]/25 dark:shadow-none">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#B8D0FF] dark:text-[#00E5FF]">
                02 · Saída prevista · {jornadaLabel} trabalhadas
              </h2>

              <div className="mt-4 flex flex-wrap items-baseline gap-3">
                <span className="font-mono text-5xl font-bold tracking-tight sm:text-6xl tnum">
                  {calculation ? formatTime(calculation.expectedExit) : '--:--'}
                </span>
                {expectedExitOffset && (
                  <span className="text-sm font-semibold text-[#00E5FF]">
                    {expectedExitOffset}
                  </span>
                )}
              </div>

              <p className="mt-2 text-sm text-[#D6E3FF] dark:text-[#C5D4E8]">
                {calculation
                  ? formatWeekdayAndDate(calculation.expectedExit)
                  : 'Aguardando entrada'}
              </p>

              {calculation && (
                <p className="mt-1.5 text-xs text-[#AFC7FA] dark:text-[#8CA6CA] tnum">
                  Entrada {formatTime(calculation.entryDate)} + {jornadaLabel} jornada +{' '}
                  {intrajornadaLabel} intervalo = {totalSpanLabel} no total
                </p>
              )}

              {liveStatusText && (
                <p className="mt-3 text-xs font-semibold text-[#00E5FF] tnum">
                  {liveStatusText}
                </p>
              )}

              {/* Actual Exit Feedback if entered */}
              {calculation?.isUsingActualExit && calculation.actualExitDate && (
                <div
                  className={`mt-4 rounded-xl px-4 py-3 text-xs leading-relaxed ${
                    calculation.exceedsLimit
                      ? 'bg-[#FF6B00]/25 text-[#FFF2E8]'
                      : 'bg-[#00E5FF]/15 text-[#E8FCFF]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    {calculation.exceedsLimit ? (
                      <AlertTriangle className="h-4 w-4 text-[#FF8A33] shrink-0" aria-hidden="true" />
                    ) : (
                      <Check className="h-4 w-4 text-[#00E5FF] shrink-0" aria-hidden="true" />
                    )}
                    <span className="tnum">
                      Saída real às {formatTime(calculation.actualExitDate)} ·{' '}
                      {formatMinutesCompact(calculation.actualWorkedMinutes || 0)} trabalhadas
                    </span>
                  </div>
                  <p className="mt-1 opacity-90">
                    {calculation.exceedsLimit
                      ? `Limite diário excedido em ${formatMinutesCompact(
                          (calculation.actualWorkedMinutes || 0) - calculation.limiteMaxMinutes,
                        )}. Descansos recalculados pela saída real.`
                      : 'Os descansos de interjornada e DSR abaixo já foram recalculados pela saída real.'}
                  </p>
                </div>
              )}

              {/* Inner Max Limit Section (Clean surface contrast, matching screenshot layout) */}
              <div className="mt-5 rounded-xl bg-white/10 p-4 sm:p-5 dark:bg-[#0B132B]/55">
                <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-[#E6EEFF] dark:text-[#FF8A33]">
                  Limite máximo · {limiteLabel} trabalhadas
                </h3>

                <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
                  <span className="font-mono text-2xl font-bold tracking-tight sm:text-3xl tnum">
                    {calculation ? formatTime(calculation.maxLimitExit) : '--:--'}
                  </span>
                  {maxLimitOffset && (
                    <span className="text-xs font-semibold text-[#FFB273]">
                      {maxLimitOffset}
                    </span>
                  )}
                </div>

                <p className="mt-1 text-xs text-[#D6E3FF] dark:text-[#C5D4E8]">
                  {calculation
                    ? formatWeekdayAndDate(calculation.maxLimitExit)
                    : 'Aguardando entrada'}
                </p>

                <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-[#FFD0A8]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#FF8A33]" aria-hidden="true" />
                  <span>Não ultrapasse o horário limite.</span>
                </p>
              </div>
            </div>

            {/* Card 02 Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!calculation}
                onClick={() =>
                  calculation &&
                  triggerCopy(
                    `${formatTime(calculation.expectedExit)} (${formatDateBR(calculation.expectedExit)})`,
                    'exit',
                  )
                }
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#00E5FF] px-4 py-2.5 text-sm font-bold text-[#0B132B] transition-colors hover:bg-[#33EBFF] disabled:cursor-not-allowed disabled:bg-white/25 disabled:text-white/70 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedTarget === 'exit' ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copiar saída prevista
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={!calculation}
                onClick={() =>
                  calculation &&
                  triggerCopy(buildSummaryText(calculation, currentScale.label), 'summary')
                }
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-[#F4F7F6] transition-colors hover:bg-white/25 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedTarget === 'summary' ? (
                  <>
                    <Check className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
                    Resumo copiado
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    Copiar resumo
                  </>
                )}
              </button>
            </div>
          </article>

          {/* CARD 03 · Interjornada · 11 horas */}
          <article className="flex flex-col justify-between overflow-hidden rounded-2xl bg-white shadow-sm border border-slate-200/80 dark:bg-[#111B3A] dark:border-white/10 dark:shadow-none">
            <div className="h-1 w-full bg-gradient-to-r from-[#0A2B96] to-[#00E5FF]" aria-hidden="true" />
            <div className="flex flex-1 flex-col justify-between p-5 sm:p-7">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#0A2B96] dark:text-[#00E5FF]">
                  03 · Interjornada · {config.interjornadaHours}{' '}
                  {config.interjornadaHours === 1 ? 'hora' : 'horas'}
                </h2>
                <p className="mt-2 text-xs text-slate-600 sm:text-sm dark:text-[#9FB0C7]">
                  Primeiro horário de retorno após a{' '}
                  {calculation?.isUsingActualExit ? 'saída real' : 'saída prevista'}:
                </p>

                <div className="mt-4">
                  <p className="text-lg font-bold text-[#0A2B96] sm:text-xl dark:text-[#F4F7F6]">
                    {calculation
                      ? formatWeekdayAndDate(calculation.interjornadaReturn)
                      : 'Aguardando entrada'}
                  </p>
                  <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                    <span className="font-mono text-4xl font-bold tracking-tight text-[#0B132B] sm:text-5xl dark:text-[#00E5FF] tnum">
                      {calculation ? formatTime(calculation.interjornadaReturn) : '--:--'}
                    </span>
                    {interOffset && (
                      <span className="text-xs font-semibold text-[#007B94] dark:text-[#8CEEFF]">
                        {interOffset}
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-[#9FB0C7]">
                  {config.interjornadaHours} horas consecutivas de descanso mínimo entre jornadas.
                </p>
              </div>

              {calculation && (
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      triggerCopy(
                        `${formatTime(calculation.interjornadaReturn)} (${formatWeekdayAndDate(calculation.interjornadaReturn)})`,
                        'inter',
                      )
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-[#0B132B] transition-colors hover:bg-slate-200 dark:bg-[#0B132B] dark:text-[#F4F7F6] dark:hover:bg-[#192852] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedTarget === 'inter' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#0088A3] dark:text-[#00E5FF]" aria-hidden="true" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copiar retorno
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadICS(
                        `Retorno ao trabalho (Interjornada ${config.interjornadaHours}h)`,
                        `Retorno mínimo após ${config.interjornadaHours}h de interjornada. Saída referência: ${formatTime(calculation.referenceExit)} (${formatDateBR(calculation.referenceExit)}).`,
                        calculation.interjornadaReturn,
                        `retorno-interjornada-${entryDate}.ics`,
                      )
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#0A2B96] transition-colors hover:bg-slate-50 dark:border-white/15 dark:text-[#00E5FF] dark:hover:bg-[#00E5FF]/10 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Lembrete (.ics)
                  </button>
                </div>
              )}
            </div>
          </article>

          {/* CARD 04 · DSR · 35 horas */}
          <article className="flex flex-col justify-between overflow-hidden rounded-2xl bg-white shadow-sm border border-slate-200/80 dark:bg-[#111B3A] dark:border-white/10 dark:shadow-none">
            <div className="h-1 w-full bg-gradient-to-r from-[#0099B8] to-[#FF6B00]" aria-hidden="true" />
            <div className="flex flex-1 flex-col justify-between p-5 sm:p-7">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[#007B94] dark:text-[#FF8A33]">
                  04 · DSR · {config.dsrHours} {config.dsrHours === 1 ? 'hora' : 'horas'}
                </h2>
                <p className="mt-2 text-xs text-slate-600 sm:text-sm dark:text-[#9FB0C7]">
                  Primeiro horário de retorno após o último dia trabalhado antes das folgas:
                </p>

                <div className="mt-4">
                  <p className="text-lg font-bold text-[#0B132B] sm:text-xl dark:text-[#F4F7F6]">
                    {calculation
                      ? formatWeekdayAndDate(calculation.dsrReturn)
                      : 'Aguardando entrada'}
                  </p>
                  <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                    <span className="font-mono text-4xl font-bold tracking-tight text-[#0B132B] sm:text-5xl dark:text-[#FF8A33] tnum">
                      {calculation ? formatTime(calculation.dsrReturn) : '--:--'}
                    </span>
                    {dsrOffset && (
                      <span className="text-xs font-semibold text-[#D95900] dark:text-[#FFB273]">
                        {dsrOffset}
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-[#9FB0C7]">
                  {config.dsrHours} horas contínuas ={' '}
                  {Math.max(0, config.dsrHours - config.interjornadaHours)}h de repouso semanal +{' '}
                  {config.interjornadaHours}h de interjornada.
                </p>
              </div>

              {calculation && (
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      triggerCopy(
                        `${formatTime(calculation.dsrReturn)} (${formatWeekdayAndDate(calculation.dsrReturn)})`,
                        'dsr',
                      )
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-[#0B132B] transition-colors hover:bg-slate-200 dark:bg-[#0B132B] dark:text-[#F4F7F6] dark:hover:bg-[#192852] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedTarget === 'dsr' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#D95900] dark:text-[#FF8A33]" aria-hidden="true" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copiar retorno
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadICS(
                        `Retorno após DSR (${config.dsrHours}h)`,
                        `Retorno mínimo após ${config.dsrHours}h de repouso semanal remunerado + interjornada. Saída referência: ${formatTime(calculation.referenceExit)} (${formatDateBR(calculation.referenceExit)}).`,
                        calculation.dsrReturn,
                        `retorno-dsr-${entryDate}.ics`,
                      )
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#B84A00] transition-colors hover:bg-[#FF6B00]/10 dark:border-white/15 dark:text-[#FF8A33] dark:hover:bg-[#FF6B00]/15 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Lembrete (.ics)
                  </button>
                </div>
              )}
            </div>
          </article>
        </section>

        {/* Parameters Summary Strip (clean unboxed hairline strip, no pill clutter) */}
        <section
          aria-label="Parâmetros ativos do cálculo"
          className="mt-6 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 dark:border-white/10 dark:bg-[#111B3A]"
        >
          <dl className="grid grid-cols-2 gap-y-3 gap-x-6 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex items-baseline gap-2">
              <dt className="text-xs text-slate-500 dark:text-[#8CA0BC]">Jornada</dt>
              <dd className="font-mono text-sm font-bold text-[#0B132B] dark:text-[#F4F7F6] tnum">
                {jornadaLabel}
              </dd>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="text-xs text-slate-500 dark:text-[#8CA0BC]">Intrajornada</dt>
              <dd className="font-mono text-sm font-bold text-[#0B132B] dark:text-[#F4F7F6] tnum">
                {intrajornadaLabel}
              </dd>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="text-xs text-slate-500 dark:text-[#8CA0BC]">Limite máx.</dt>
              <dd className="font-mono text-sm font-bold text-[#D95900] dark:text-[#FF8A33] tnum">
                {limiteLabel}
              </dd>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="text-xs text-slate-500 dark:text-[#8CA0BC]">Interjornada</dt>
              <dd className="font-mono text-sm font-bold text-[#007B94] dark:text-[#00E5FF] tnum">
                {config.interjornadaHours}h
              </dd>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="text-xs text-slate-500 dark:text-[#8CA0BC]">DSR remunerado</dt>
              <dd className="font-mono text-sm font-bold text-[#0B132B] dark:text-[#F4F7F6] tnum">
                {config.dsrHours}h
              </dd>
            </div>
          </dl>
        </section>

        {/* Visual Cycle Timeline */}
        {calculation && (
          <div className="mt-6">
            <ShiftTimeline calc={calculation} />
          </div>
        )}

        {/* Rules & Important Notice — faithful to reference image bottom section */}
        <section
          aria-label="Regras de cálculo e observações"
          className="mt-6 rounded-2xl border border-[#0A2B96]/15 bg-[#E8EEFC]/75 p-5 sm:p-6 text-xs leading-relaxed text-[#1A2A52] sm:text-sm dark:border-[#00E5FF]/15 dark:bg-[#0F1A38]/85 dark:text-[#C5D4E8]"
        >
          <p>
            <strong className="font-bold text-[#0B132B] dark:text-[#F4F7F6]">Regras:</strong>{' '}
            saída prevista = entrada + {totalSpanLabel} ({jornadaLabel} trabalhadas +{' '}
            {intrajornadaLabel} de intrajornada); limite de {limiteLabel} trabalhadas = entrada +{' '}
            {limiteMaxMinutes !== null && intrajornadaMinutes !== null
              ? formatMinutesCompact(limiteMaxMinutes + intrajornadaMinutes)
              : '--'}
            ; interjornada = saída + {config.interjornadaHours}h; DSR = última saída antes das
            folgas + {config.dsrHours}h.
          </p>
          <p className="mt-2.5">
            <strong className="font-bold text-[#0B132B] dark:text-[#F4F7F6]">Atenção:</strong> os
            descansos são calculados a partir da saída prevista (ou da saída real, se informada em
            ajustes avançados). O intervalo intrajornada de {intrajornadaLabel} não conta como tempo
            trabalhado. Para usar o DSR, informe a entrada do último dia trabalhado antes da folga.
            O retorno real também depende da {currentScale.label.toLowerCase()}.
          </p>
        </section>

        {/* Saved Local History */}
        {history.length > 0 && (
          <div className="mt-6">
            <ShiftHistory
              records={history}
              onLoadRecord={handleLoadRecord}
              onDeleteRecord={handleDeleteRecord}
              onClearAll={handleClearHistory}
            />
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="mx-auto max-w-6xl px-4 pb-8 pt-2 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200/80 pt-5 text-xs text-slate-500 sm:flex-row dark:border-white/10 dark:text-[#8CA0BC]">
          <span>TecSoluções · Gestão de Jornada e Descansos</span>
          <span>Cálculos executados localmente no dispositivo · Funciona offline</span>
        </div>
      </footer>

      <OfflineIndicator />
    </div>
  );
}
