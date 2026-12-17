import { useState } from 'react';
import { Check, Eye, EyeOff, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import type { AgentConfig, BotProfile, GeminiModelId } from '../../lib/types.ts';
import { DEFAULT_AGENT_CONFIG, PROMPT_PRESETS } from '../../lib/presets.ts';

interface AgentConfigPanelProps {
  bots: BotProfile[];
  activeBotId: string;
  onSelectBot: (botId: string) => void;
  onOpenAddBot: () => void;
  onDeleteBot: (botId: string) => void;
  config: AgentConfig;
  onChangeConfig: (next: AgentConfig) => void;
  botToken: string;
  onChangeBotToken: (token: string) => void;
  onSaveConfig: () => Promise<void>;
  isSaving: boolean;
  saveFeedback: string | null;
  serverEnvStatus: {
    hasServerGeminiKey: boolean;
    hasServerTelegramToken: boolean;
  };
  onGoToDeploy: () => void;
}

export function AgentConfigPanel({
  bots,
  activeBotId,
  onSelectBot,
  onOpenAddBot,
  onDeleteBot,
  config,
  onChangeConfig,
  botToken,
  onChangeBotToken,
  onSaveConfig,
  isSaving,
  saveFeedback,
  serverEnvStatus,
  onGoToDeploy,
}: AgentConfigPanelProps) {
  const [showToken, setShowToken] = useState(false);

  const activePreset = PROMPT_PRESETS.find((p) => p.prompt === config.systemPrompt)?.id ?? null;

  const handleModelChange = (model: GeminiModelId) => {
    onChangeConfig({ ...config, model });
  };

  const handleTemperatureChange = (value: number) => {
    onChangeConfig({ ...config, temperature: value });
  };

  const handlePromptChange = (systemPrompt: string) => {
    onChangeConfig({ ...config, systemPrompt });
  };

  const handleResetDefaults = () => {
    onChangeConfig(DEFAULT_AGENT_CONFIG);
  };

  return (
    <section
      aria-labelledby="config-heading"
      className="flex flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131924]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div>
          <h1 id="config-heading" className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Bot va AI Konfiguratsiyasi
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Gemini modeli, harorat va tizim ko‘rsatmalarini boshqaring
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAddBot}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 whitespace-nowrap shrink-0 transition-colors hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-300 dark:hover:bg-sky-900/60"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Yangi bot qo‘shish</span>
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 whitespace-nowrap shrink-0 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Asl holat</span>
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col divide-y divide-slate-200 dark:divide-slate-800">
        {/* Bot Profile Switcher & Token */}
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[200px] flex-1">
              <label
                htmlFor="active-bot-select"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Faol Telegram Bot ({bots.length} ta)
              </label>
              <select
                id="active-bot-select"
                value={activeBotId}
                onChange={(e) => onSelectBot(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:focus:border-sky-400 dark:focus:bg-slate-900"
              >
                {bots.map((bot) => (
                  <option key={bot.id} value={bot.id}>
                    {bot.name} {bot.botToken ? '· Token kiritilgan' : '· Token kiritilmagan'}
                  </option>
                ))}
              </select>
            </div>

            {bots.length > 1 && (
              <button
                type="button"
                onClick={() => onDeleteBot(activeBotId)}
                aria-label="Joriy botni o‘chirish"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-medium text-red-700 whitespace-nowrap shrink-0 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>O‘chirish</span>
              </button>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label
                htmlFor="telegram-bot-token"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                TELEGRAM_BOT_TOKEN
              </label>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {serverEnvStatus.hasServerTelegramToken
                  ? 'Server .env ulangan · Lokal token ixtiyoriy'
                  : 'Faqat brauzer localStorage xotirasida'}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                id="telegram-bot-token"
                type={showToken ? 'text' : 'password'}
                value={botToken}
                onChange={(e) => onChangeBotToken(e.target.value)}
                placeholder="123456789:AAH... (@BotFather tokeni)"
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:bg-slate-900"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                aria-label={showToken ? 'Tokenni yashirish' : 'Tokenni ko‘rsatish'}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                {showToken ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <div>
              <span className="font-mono font-medium text-slate-800 dark:text-slate-200">GEMINI_API_KEY</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>
                {serverEnvStatus.hasServerGeminiKey
                  ? 'Server muhitida faol (xavfsiz proksi)'
                  : 'Server muhiti (.env / Secrets) orqali sozlanadi'}
              </span>
            </div>
            <button
              type="button"
              onClick={onGoToDeploy}
              className="font-medium text-sky-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-sm dark:text-sky-400 whitespace-nowrap shrink-0"
            >
              .env qo‘llanmasi
            </button>
          </div>
        </div>

        {/* Model & Temperature */}
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="gemini-model-select"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              AI Model
            </label>
            <select
              id="gemini-model-select"
              value={config.model}
              onChange={(e) => handleModelChange(e.target.value as GeminiModelId)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:focus:border-sky-400 dark:focus:bg-slate-900"
            >
              <option value="gemini-4-hydrogen">gemini-4-hydrogen (Gemini Flash — Faol)</option>
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Tezkor Lite)</option>
              <option value="gemini-2.5-flash">gemini-2.5-flash (2.5 Flash)</option>
              <option value="gemini-2.5-pro">gemini-2.5-pro (2.5 Pro)</option>
            </select>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {config.model === 'gemini-4-hydrogen'
                ? 'Tavsiya etilgan tezkor model (fikrlash darajasi moslanadi).'
                : config.model === 'gemini-3.5-flash-lite'
                  ? 'Eng kam kechikish va bevosita temperature boshqaruvi.'
                  : 'Mavjud 2.5 API kalitlar uchun moslik rejimi.'}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="temperature-slider"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Temperature (Ijodiylik)
              </label>
              <span className="font-mono text-xs font-semibold tabular-nums text-sky-600 dark:text-sky-400">
                {config.temperature.toFixed(1)}
              </span>
            </div>
            <input
              id="temperature-slider"
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={config.temperature}
              onChange={(e) => handleTemperatureChange(Number(e.target.value))}
              className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-sky-600 dark:bg-slate-700 dark:accent-sky-400"
            />
            <div className="mt-1.5 flex justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              <span>0.0 Aniq</span>
              <span>0.7 Muvozanat</span>
              <span>2.0 Ijodiy</span>
            </div>
          </div>
        </div>

        {/* System Prompt & Presets */}
        <div className="flex flex-1 flex-col p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="system-prompt-editor"
              className="text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              System Prompt (Agent shaxsiyati)
            </label>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {config.systemPrompt.length} / 8000 belgi
            </span>
          </div>

          <div
            role="group"
            aria-label="Tayyor shablonlar"
            className="mt-2.5 grid grid-cols-1 gap-1 rounded-lg bg-slate-100 p-1 sm:grid-cols-3 dark:bg-slate-900/70"
          >
            {PROMPT_PRESETS.map((preset) => {
              const selected = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePromptChange(preset.prompt)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap truncate transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                    selected
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {preset.title}
                </button>
              );
            })}
          </div>

          <textarea
            id="system-prompt-editor"
            rows={6}
            maxLength={8000}
            value={config.systemPrompt}
            onChange={(e) => handlePromptChange(e.target.value)}
            placeholder="Bot qanday ohangda va qaysi tilda javob berishini yozing..."
            className="mt-3 w-full flex-1 resize-y rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:bg-slate-900"
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {saveFeedback ? (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  {saveFeedback}
                </span>
              ) : (
                'Oxirgi 10 ta xabar suhbat xotirasida saqlanadi'
              )}
            </span>

            <button
              type="button"
              onClick={() => void onSaveConfig()}
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-sky-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isSaving ? 'Saqlanmoqda...' : 'Sozlamalarni saqlash'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
