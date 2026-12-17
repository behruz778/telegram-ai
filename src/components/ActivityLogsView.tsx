import { useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw, Trash2 } from 'lucide-react';
import type { ActivityLogEntry } from '../../lib/types.ts';

interface ActivityLogsViewProps {
  logs: ActivityLogEntry[];
  isLoading: boolean;
  onRefresh: () => Promise<void>;
  onClear: () => Promise<void>;
}

type LogFilter = 'all' | 'success' | 'error';

export function ActivityLogsView({ logs, isLoading, onRefresh, onClear }: ActivityLogsViewProps) {
  const [filter, setFilter] = useState<LogFilter>('all');

  const filteredLogs = logs.filter((entry) => {
    if (filter === 'all') return true;
    return entry.status === filter;
  });

  const sourceLabels: Record<ActivityLogEntry['source'], string> = {
    webhook: 'Webhook',
    simulator: 'Simulyator',
    'webhook-manager': 'Webhook Manager',
  };

  return (
    <section
      aria-labelledby="logs-heading"
      className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131924]"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
        <div>
          <h1 id="logs-heading" className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Faoliyat va Xatolar Jurnali
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Jami {logs.length} ta yozuv · Oxirgi so‘rovlar kechikishi va holati
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Jurnal filtri"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900/70"
          >
            {(
              [
                { id: 'all', label: 'Barchasi' },
                { id: 'success', label: 'Muvaffaqiyatli' },
                { id: 'error', label: 'Xatolar' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  filter === item.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void onRefresh()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Yangilash</span>
          </button>

          <button
            type="button"
            onClick={() => void onClear()}
            disabled={logs.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tozalash</span>
          </button>
        </div>
      </div>

      {isLoading && logs.length === 0 ? (
        <div className="space-y-2 p-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-10 w-full animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {logs.length === 0 ? 'Hozircha faoliyat yozuvlari mavjud emas' : 'Tanlangan filtr bo‘yicha yozuv topilmadi'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Simulyatorda xabar yuboring yoki Webhook amallarini bajaring — natijalar shu yerda ko‘rinadi.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
                <th className="px-5 py-2.5 font-medium">Vaqt</th>
                <th className="px-4 py-2.5 font-medium">Manba</th>
                <th className="px-4 py-2.5 font-medium">Tur / Buyruq</th>
                <th className="px-4 py-2.5 font-medium">Model</th>
                <th className="px-4 py-2.5 text-right font-medium">Kechikish</th>
                <th className="px-4 py-2.5 font-medium">Holat</th>
                <th className="px-5 py-2.5 font-medium">Xabar / Tafsilot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredLogs.map((entry) => (
                <tr
                  key={entry.id}
                  className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="px-5 py-2.5 font-mono tabular-nums text-slate-600 whitespace-nowrap dark:text-slate-300">
                    {new Date(entry.timestamp).toLocaleTimeString('uz-UZ', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap dark:text-slate-300">
                    {sourceLabels[entry.source]}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-800 whitespace-nowrap dark:text-slate-200">
                    {entry.commandOrType}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-600 whitespace-nowrap dark:text-slate-400">
                    {entry.model}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap dark:text-slate-300">
                    {entry.latencyMs} ms
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    {entry.status === 'success' ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Muvaffaqiyatli
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-red-700 dark:text-red-400">
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Xato
                      </span>
                    )}
                  </td>
                  <td className="max-w-sm truncate px-5 py-2.5 text-slate-700 dark:text-slate-300">
                    {entry.errorMessage ? `${entry.errorMessage} — ${entry.messagePreview}` : entry.messagePreview}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
