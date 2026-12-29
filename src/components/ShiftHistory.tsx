import {Download, RotateCcw, Trash2} from 'lucide-react';
import type {ShiftHistoryRecord} from '../utils/shiftCalculator';

interface ShiftHistoryProps {
  records: ShiftHistoryRecord[];
  onLoadRecord: (record: ShiftHistoryRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
}

function formatEntryDateBR(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function ShiftHistory({
  records,
  onLoadRecord,
  onDeleteRecord,
  onClearAll,
}: ShiftHistoryProps) {
  if (records.length === 0) {
    return null;
  }

  const handleExportCSV = () => {
    const header = [
      'Data Entrada',
      'Hora Entrada',
      'Jornada',
      'Intrajornada',
      'Saída Prevista',
      'Saída Real',
      'Retorno Interjornada',
      'Retorno DSR',
      'Escala',
      'Excedeu Limite',
    ];
    const rows = records.map((r) => [
      formatEntryDateBR(r.entryDateStr),
      r.entryTimeStr,
      r.jornada,
      r.intrajornada,
      `${r.expectedExitFormatted} (${r.expectedExitDateBR})`,
      r.actualExitTimeStr || '-',
      r.interjornadaFormatted,
      r.dsrFormatted,
      r.scaleLabel,
      r.exceedsLimit ? 'Sim' : 'Não',
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';'))
      .join('\n');

    const blob = new Blob([`\uFEFF${csv}`], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'historico-jornadas-tecsolucoes.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section
      aria-label="Histórico local de cálculos"
      className="rounded-2xl bg-white p-5 sm:p-6 shadow-sm border border-slate-200/80 dark:bg-[#111B3A] dark:border-white/10 dark:shadow-none"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-bold tracking-wide text-[#0B132B] dark:text-[#F4F7F6]">
            Histórico salvo neste dispositivo
          </h2>
          <p className="text-xs text-slate-600 dark:text-[#9FB0C7]">
            {records.length} {records.length === 1 ? 'registro salvo' : 'registros salvos'} localmente
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#0B132B] transition-colors hover:bg-slate-100 dark:border-white/10 dark:bg-[#0B132B]/70 dark:text-[#F4F7F6] dark:hover:bg-[#162347] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-transparent px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 dark:border-white/10 dark:text-[#9FB0C7] dark:hover:bg-[#FF6B00]/15 dark:hover:text-[#FF8A33] dark:hover:border-[#FF6B00]/30 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Limpar tudo
          </button>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto -mx-5 px-5 sm:mx-0 sm:px-0">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 dark:border-white/10 dark:text-[#8CA0BC]">
              <th className="py-2.5 pr-4 font-semibold">Entrada</th>
              <th className="py-2.5 px-3 font-semibold">Jornada</th>
              <th className="py-2.5 px-3 font-semibold">Saída prevista</th>
              <th className="py-2.5 px-3 font-semibold">Interjornada</th>
              <th className="py-2.5 px-3 font-semibold">DSR</th>
              <th className="py-2.5 pl-3 text-right font-semibold">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            {records.map((rec) => (
              <tr
                key={rec.id}
                className="transition-colors hover:bg-slate-50/80 dark:hover:bg-white/[0.03]"
              >
                <td className="py-3 pr-4 tnum">
                  <div className="font-mono font-semibold text-[#0B132B] dark:text-[#F4F7F6]">
                    {rec.entryTimeStr}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-[#8CA0BC]">
                    {formatEntryDateBR(rec.entryDateStr)} · {rec.scaleLabel}
                  </div>
                </td>
                <td className="py-3 px-3 font-mono text-slate-700 dark:text-[#D1DCEB] tnum">
                  {rec.jornada}
                  <div className="font-sans text-[11px] text-slate-500 dark:text-[#8CA0BC]">
                    Intraj. {rec.intrajornada}
                  </div>
                </td>
                <td className="py-3 px-3 tnum">
                  <div className="font-mono font-semibold text-[#0A2B96] dark:text-[#00E5FF]">
                    {rec.expectedExitFormatted}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-[#8CA0BC]">
                    {rec.expectedExitDateBR}
                    {rec.exceedsLimit && (
                      <span className="ml-1.5 font-semibold text-[#D95900] dark:text-[#FF8A33]">
                        (acima do limite)
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-3 px-3 font-mono text-slate-700 dark:text-[#D1DCEB] tnum">
                  {rec.interjornadaFormatted}
                </td>
                <td className="py-3 px-3 font-mono text-slate-700 dark:text-[#D1DCEB] tnum">
                  {rec.dsrFormatted}
                </td>
                <td className="py-3 pl-3 text-right">
                  <div className="inline-flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onLoadRecord(rec)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B132B] dark:text-[#9FB0C7] dark:hover:bg-white/10 dark:hover:text-[#00E5FF] cursor-pointer"
                      title="Recarregar este cálculo"
                      aria-label={`Recarregar registro de ${formatEntryDateBR(rec.entryDateStr)}`}
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(rec.id)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:text-[#9FB0C7] dark:hover:bg-[#FF6B00]/15 dark:hover:text-[#FF8A33] cursor-pointer"
                      title="Excluir registro"
                      aria-label={`Excluir registro de ${formatEntryDateBR(rec.entryDateStr)}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
