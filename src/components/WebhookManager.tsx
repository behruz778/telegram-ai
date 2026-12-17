import { useState } from 'react';
import { Activity, AlertCircle, CheckCircle2, Link2, Plus, Trash2 } from 'lucide-react';
import type { TelegramWebhookInfo } from '../../lib/types.ts';
import { validateWebhookUrl } from '../../lib/telegram-utils.ts';

interface WebhookManagerProps {
  activeBotName: string;
  onOpenAddBot: () => void;
  botToken: string;
  onChangeBotToken: (token: string) => void;
  webhookUrl: string;
  onChangeWebhookUrl: (url: string) => void;
  hasServerTelegramToken: boolean;
  onActivityLogged: () => void;
}

export function WebhookManager({
  activeBotName,
  onOpenAddBot,
  botToken,
  onChangeBotToken,
  webhookUrl,
  onChangeWebhookUrl,
  hasServerTelegramToken,
  onActivityLogged,
}: WebhookManagerProps) {
  const [loadingAction, setLoadingAction] = useState<'set' | 'info' | 'delete' | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [webhookInfo, setWebhookInfo] = useState<TelegramWebhookInfo | null>(null);
  const [rawResponse, setRawResponse] = useState<unknown>(null);

  const handleUseCurrentOrigin = () => {
    const origin = window.location.origin;
    onChangeWebhookUrl(`${origin}/api/webhook`);
    setStatusMessage(null);
  };

  const executeAction = async (action: 'set' | 'info' | 'delete') => {
    setStatusMessage(null);

    if (!botToken.trim() && !hasServerTelegramToken) {
      setStatusMessage({
        type: 'error',
        text: 'TELEGRAM_BOT_TOKEN kiriting yoki server .env muhitida sozlang.',
      });
      return;
    }

    if (action === 'set') {
      const check = validateWebhookUrl(webhookUrl);
      if (!check.valid) {
        setStatusMessage({ type: 'error', text: check.error ?? 'Webhook URL noto‘g‘ri.' });
        return;
      }
    }

    setLoadingAction(action);
    try {
      const response = await fetch('/api/telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          botToken: botToken.trim() || undefined,
          webhookUrl: webhookUrl.trim(),
        }),
      });

      const data = (await response.json()) as {
        ok: boolean;
        result?: TelegramWebhookInfo | boolean;
        description?: string;
        error?: string;
      };
      setRawResponse(data);

      if (!response.ok || !data.ok) {
        setStatusMessage({
          type: 'error',
          text: data.error || data.description || 'Telegram API xatosi yuz berdi.',
        });
      } else {
        if (action === 'info' && data.result && typeof data.result === 'object') {
          setWebhookInfo(data.result as TelegramWebhookInfo);
          setStatusMessage({
            type: 'success',
            text: data.result.url
              ? 'Webhook faol va Telegram bilan bog‘langan.'
              : 'Hozircha faol Webhook ulanmagan.',
          });
        } else if (action === 'set') {
          setStatusMessage({
            type: 'success',
            text: 'Webhook muvaffaqiyatli o‘rnatildi.',
          });
        } else if (action === 'delete') {
          setWebhookInfo(null);
          setStatusMessage({
            type: 'success',
            text: 'Webhook muvaffaqiyatli o‘chirildi.',
          });
        }
      }
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Server bilan bog‘lanishda tarmoq xatosi.',
      });
    } finally {
      setLoadingAction(null);
      onActivityLogged();
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section
        aria-labelledby="webhook-controls-heading"
        className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131924] lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h1 id="webhook-controls-heading" className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Bir bosishda Webhook Boshqaruvi
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Faol bot: <strong className="font-medium text-slate-700 dark:text-slate-200">{activeBotName}</strong> ·{' '}
              <code className="font-mono">/api/webhook</code>
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddBot}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 whitespace-nowrap shrink-0 transition-colors hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300 dark:hover:bg-sky-900/60"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Yangi bot qo‘shish</span>
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="webhook-bot-token"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                TELEGRAM_BOT_TOKEN
              </label>
              {hasServerTelegramToken && (
                <span className="text-xs text-emerald-600 dark:text-emerald-400">
                  Server .env tokeni mavjud
                </span>
              )}
            </div>
            <input
              id="webhook-bot-token"
              type="password"
              value={botToken}
              onChange={(e) => onChangeBotToken(e.target.value)}
              placeholder={
                hasServerTelegramToken
                  ? 'Server .env tokenidan foydalaniladi (yoki boshqa token kiriting)'
                  : '123456789:AAH... (@BotFather tokeni)'
              }
              autoComplete="off"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="webhook-url-input"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Deploy qilingan Webhook URL (HTTPS)
              </label>
              <button
                type="button"
                onClick={handleUseCurrentOrigin}
                className="text-xs font-medium text-sky-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-sm dark:text-sky-400"
              >
                Joriy manzilni qo‘yish
              </button>
            </div>
            <input
              id="webhook-url-input"
              type="url"
              value={webhookUrl}
              onChange={(e) => onChangeWebhookUrl(e.target.value)}
              placeholder="https://sizning-loyihangiz.vercel.app/api/webhook"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => void executeAction('set')}
              disabled={loadingAction !== null}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-sky-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950"
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{loadingAction === 'set' ? 'Ulanmoqda...' : 'Webhookni ulash (Set)'}</span>
            </button>

            <button
              type="button"
              onClick={() => void executeAction('info')}
              disabled={loadingAction !== null}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{loadingAction === 'info' ? 'Tekshirilmoqda...' : 'Holatni tekshirish'}</span>
            </button>

            <button
              type="button"
              onClick={() => void executeAction('delete')}
              disabled={loadingAction !== null}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700 whitespace-nowrap shrink-0 transition-colors hover:bg-red-100 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{loadingAction === 'delete' ? 'O‘chirilmoqda...' : 'Webhookni o‘chirish'}</span>
            </button>
          </div>

          {statusMessage && (
            <div
              role="status"
              className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                statusMessage.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}
        </div>
      </section>

      {/* Webhook Status & JSON Inspector */}
      <section
        aria-labelledby="webhook-info-heading"
        className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131924] lg:col-span-5"
      >
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 id="webhook-info-heading" className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            getWebhookInfo Natijasi
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Telegram serveridan qaytgan jonli holat va xatolar
          </p>
        </div>

        <div className="p-6">
          {webhookInfo ? (
            <dl className="divide-y divide-slate-200 text-xs dark:divide-slate-800">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-slate-500 dark:text-slate-400">Ulangan URL</dt>
                <dd className="font-mono text-right text-slate-900 break-all dark:text-slate-100">
                  {webhookInfo.url || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-slate-500 dark:text-slate-400">Kutilayotgan xabarlar</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {webhookInfo.pending_update_count}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-slate-500 dark:text-slate-400">Maksimal ulanishlar</dt>
                <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {webhookInfo.max_connections ?? 40}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-slate-500 dark:text-slate-400">Oxirgi Telegram xatosi</dt>
                <dd className="text-right text-slate-900 dark:text-slate-100">
                  {webhookInfo.last_error_message || 'Xato yo‘q'}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Natijani ko‘rish uchun «Holatni tekshirish» tugmasini bosing. Barcha so‘rovlar xavfsiz tarzda backend proksi orqali yuboriladi.
            </p>
          )}

          {rawResponse !== null && (
            <div className="mt-5">
              <p className="mb-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                API javobi (JSON)
              </p>
              <pre className="max-h-56 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                {JSON.stringify(rawResponse, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
