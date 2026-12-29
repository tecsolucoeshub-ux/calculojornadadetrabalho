import {
  formatMinutesCompact,
  formatShortWeekdayAndDate,
  formatTime,
  type ShiftCalculation,
} from '../utils/shiftCalculator';

interface ShiftTimelineProps {
  calc: ShiftCalculation;
}

export function ShiftTimeline({calc}: ShiftTimelineProps) {
  const totalCycleMin =
    calc.jornadaMinutes + calc.intrajornadaMinutes + calc.dsrMinutes;
  const safeTotal = Math.max(totalCycleMin, 1);

  const workPct = (calc.jornadaMinutes / safeTotal) * 100;
  const intraPct = (calc.intrajornadaMinutes / safeTotal) * 100;
  const interPct = (Math.min(calc.interjornadaMinutes, calc.dsrMinutes) / safeTotal) * 100;
  const extraDsrMinutes = Math.max(0, calc.dsrMinutes - calc.interjornadaMinutes);
  const extraDsrPct = (extraDsrMinutes / safeTotal) * 100;

  return (
    <section
      aria-label="Linha do tempo da jornada e descansos"
      className="rounded-2xl bg-white p-5 sm:p-6 shadow-sm border border-slate-200/80 dark:bg-[#111B3A] dark:border-white/10 dark:shadow-none"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h2 className="text-sm font-bold tracking-wide text-[#0B132B] dark:text-[#F4F7F6]">
          05 · Ciclo completo da jornada
        </h2>
        <p className="text-xs text-slate-600 dark:text-[#9FB0C7] tnum">
          Duração total do ciclo: {formatMinutesCompact(totalCycleMin)}
        </p>
      </div>

      {/* Proportional bar */}
      <div
        className="mt-4 flex h-4 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#0B132B]"
        role="img"
        aria-label={`Jornada ${formatMinutesCompact(calc.jornadaMinutes)}, intrajornada ${formatMinutesCompact(calc.intrajornadaMinutes)}, interjornada ${formatMinutesCompact(calc.interjornadaMinutes)}, DSR ${formatMinutesCompact(calc.dsrMinutes)}`}
      >
        <div
          style={{width: `${workPct}%`}}
          className="h-full bg-[#0A2B96] dark:bg-[#00E5FF] transition-all duration-200"
          title={`Jornada trabalhada: ${formatMinutesCompact(calc.jornadaMinutes)}`}
        />
        <div
          style={{width: `${intraPct}%`}}
          className="h-full bg-slate-400 dark:bg-slate-400 transition-all duration-200"
          title={`Intrajornada: ${formatMinutesCompact(calc.intrajornadaMinutes)}`}
        />
        <div
          style={{width: `${interPct}%`}}
          className="h-full bg-[#0099B8] dark:bg-[#0099B8] transition-all duration-200"
          title={`Interjornada: ${formatMinutesCompact(calc.interjornadaMinutes)}`}
        />
        {extraDsrPct > 0 && (
          <div
            style={{width: `${extraDsrPct}%`}}
            className="h-full bg-[#FF6B00] transition-all duration-200"
            title={`Repouso semanal adicional: ${formatMinutesCompact(extraDsrMinutes)}`}
          />
        )}
      </div>

      {/* Legend + timestamps */}
      <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-[#9FB0C7]">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#0A2B96] dark:bg-[#00E5FF]" aria-hidden="true" />
            <span>Entrada</span>
          </div>
          <p className="mt-1 font-mono text-base font-bold text-[#0B132B] dark:text-[#F4F7F6] tnum">
            {formatTime(calc.entryDate)}
          </p>
          <p className="text-xs text-slate-500 dark:text-[#8CA0BC]">
            {formatShortWeekdayAndDate(calc.entryDate)}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-[#9FB0C7]">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-slate-400" aria-hidden="true" />
            <span>{calc.isUsingActualExit ? 'Saída real' : 'Saída prevista'}</span>
          </div>
          <p className="mt-1 font-mono text-base font-bold text-[#0B132B] dark:text-[#F4F7F6] tnum">
            {formatTime(calc.referenceExit)}
          </p>
          <p className="text-xs text-slate-500 dark:text-[#8CA0BC]">
            {formatShortWeekdayAndDate(calc.referenceExit)}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-[#9FB0C7]">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#0099B8]" aria-hidden="true" />
            <span>Após interjornada</span>
          </div>
          <p className="mt-1 font-mono text-base font-bold text-[#0B132B] dark:text-[#F4F7F6] tnum">
            {formatTime(calc.interjornadaReturn)}
          </p>
          <p className="text-xs text-slate-500 dark:text-[#8CA0BC]">
            {formatShortWeekdayAndDate(calc.interjornadaReturn)}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-[#9FB0C7]">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-[#FF6B00]" aria-hidden="true" />
            <span>Após DSR</span>
          </div>
          <p className="mt-1 font-mono text-base font-bold text-[#0B132B] dark:text-[#F4F7F6] tnum">
            {formatTime(calc.dsrReturn)}
          </p>
          <p className="text-xs text-slate-500 dark:text-[#8CA0BC]">
            {formatShortWeekdayAndDate(calc.dsrReturn)}
          </p>
        </div>
      </div>
    </section>
  );
}
