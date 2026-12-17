import { useEffect, useState } from 'react';
import { Eye, EyeOff, Plus, X } from 'lucide-react';
import type { GeminiModelId } from '../../lib/types.ts';
import { PROMPT_PRESETS } from '../../lib/presets.ts';

interface AddBotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateBot: (input: {
    name: string;
    botToken: string;
    model: GeminiModelId;
    systemPrompt: string;
  }) => void;
}

export function AddBotModal({ isOpen, onClose, onCreateBot }: AddBotModalProps) {
  const [name, setName] = useState('');
  const [botToken, setBotToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [model, setModel] = useState<GeminiModelId>('gemini-4-hydrogen');
  const [presetId, setPresetId] = useState<'support' | 'sales' | 'writer'>('support');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedToken = botToken.trim();

    if (!trimmedName) {
      setError('Bot nomini kiriting (masalan: Sotuv Boti).');
      return;
    }
    if (!trimmedToken || !trimmedToken.includes(':')) {
      setError('@BotFather dan olingan haqiqiy TELEGRAM_BOT_TOKEN kiriting (masalan: 123456789:AAH...).');
      return;
    }

    const selectedPreset = PROMPT_PRESETS.find((p) => p.id === presetId) ?? PROMPT_PRESETS[0];
    onCreateBot({
      name: trimmedName,
      botToken: trimmedToken,
      model,
      systemPrompt: selectedPreset.prompt,
    });

    setName('');
    setBotToken('');
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-bot-modal-title"
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#131924]"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 id="add-bot-modal-title" className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Yangi Telegram Bot Qo‘shish
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              @BotFather tokeni va boshlang‘ich agent sozlamalarini kiriting
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Oynani yopish"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label
              htmlFor="new-bot-name"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              Bot nomi
            </label>
            <input
              id="new-bot-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="Masalan: Mijozlarga Yordam Boti"
              autoFocus
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <div>
            <label
              htmlFor="new-bot-token"
              className="block text-sm font-medium text-slate-800 dark:text-slate-200"
            >
              TELEGRAM_BOT_TOKEN
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                id="new-bot-token"
                type={showToken ? 'text' : 'password'}
                value={botToken}
                onChange={(e) => {
                  setBotToken(e.target.value);
                  setError(null);
                }}
                placeholder="123456789:AAH... (@BotFather tokeni)"
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder:text-slate-500"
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

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-bot-model"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                AI Model
              </label>
              <select
                id="new-bot-model"
                value={model}
                onChange={(e) => setModel(e.target.value as GeminiModelId)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100"
              >
                <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="new-bot-preset"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                Boshlang‘ich shablon
              </label>
              <select
                id="new-bot-preset"
                value={presetId}
                onChange={(e) => setPresetId(e.target.value as 'support' | 'sales' | 'writer')}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100"
              >
                {PROMPT_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Botni qo‘shish</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
