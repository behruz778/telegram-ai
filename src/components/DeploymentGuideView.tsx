import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { AgentConfig } from '../../lib/types.ts';

interface DeploymentGuideViewProps {
  config: AgentConfig;
}

export function DeploymentGuideView({ config }: DeploymentGuideViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const envBlock = [
    '# Vercel / Server Environment Variables',
    'TELEGRAM_BOT_TOKEN="123456789:AAH_YOUR_BOT_TOKEN"',
    'GEMINI_API_KEY="AIza_YOUR_GEMINI_API_KEY"',
    `AGENT_MODEL="${config.model}"`,
    `AGENT_TEMPERATURE="${config.temperature}"`,
    `AGENT_SYSTEM_PROMPT=${JSON.stringify(config.systemPrompt)}`,
  ].join('\n');

  const vercelJsonBlock = JSON.stringify(
    {
      version: 2,
      buildCommand: 'npm run build',
      outputDirectory: 'dist',
      functions: {
        'api/**/*.ts': { maxDuration: 30 },
      },
      rewrites: [
        { source: '/api/(.*)', destination: '/api/$1' },
        { source: '/((?!api/).*)', destination: '/index.html' },
      ],
    },
    null,
    2
  );

  const curlTestBlock = `curl -X POST https://sizning-loyihangiz.vercel.app/api/webhook \\
  -H "Content-Type: application/json" \\
  -d '{"update_id": 1001, "message": {"message_id": 1, "date": 1700000000, "chat": {"id": 12345, "type": "private"}, "from": {"id": 12345, "first_name": "Aziz"}, "text": "/start"}}'`;

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section
        aria-labelledby="env-heading"
        className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131924] lg:col-span-7"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h1 id="env-heading" className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              .env O‘zgaruvchilari va Nusxalash
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Maxfiy kalitlar faqat server muhitida saqlanadi va brauzer kodiga kiritilmaydi
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy('env', envBlock)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950"
          >
            {copiedId === 'env' ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Nusxalandi</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>.env nusxalash</span>
              </>
            )}
          </button>
        </div>

        <div className="space-y-5 p-6">
          <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
            {envBlock}
          </pre>

          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-slate-800 dark:text-slate-200">
                vercel.json (Serverless marshrutlar)
              </h2>
              <button
                type="button"
                onClick={() => void handleCopy('vercel', vercelJsonBlock)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {copiedId === 'vercel' ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Nusxalandi</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>vercel.json nusxalash</span>
                  </>
                )}
              </button>
            </div>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              {vercelJsonBlock}
            </pre>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="deploy-steps-heading"
        className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131924] lg:col-span-5"
      >
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 id="deploy-steps-heading" className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Vercelga Joylashtirish Tartibi
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Ishlab chiqarish (production) muhitiga chiqarish qadamlari
          </p>
        </div>

        <div className="space-y-5 p-6 text-sm text-slate-700 dark:text-slate-300">
          <ol className="space-y-4 text-xs leading-relaxed">
            <li>
              <strong className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                01. Telegram Bot yarating
              </strong>
              Telegramda <code className="font-mono text-sky-600 dark:text-sky-400">@BotFather</code> orqali{' '}
              <code className="font-mono">/newbot</code> buyrug‘ini yuboring va olingan{' '}
              <code className="font-mono">TELEGRAM_BOT_TOKEN</code> qiymatini saqlang.
            </li>
            <li>
              <strong className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                02. Vercel Environment Variables qo‘shing
              </strong>
              Vercel loyiha sozlamalarida (Settings → Environment Variables) chap tomondagi{' '}
              <code className="font-mono">.env</code> o‘zgaruvchilarini kiriting.
            </li>
            <li>
              <strong className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                03. Webhookni ulang
              </strong>
              Deploy yakunlangach, «Webhook» bo‘limiga o‘tib{' '}
              <code className="font-mono">https://&lt;domain&gt;/api/webhook</code> manzilini bir bosishda ulang.
            </li>
            <li>
              <strong className="block text-sm font-semibold text-slate-900 dark:text-slate-100">
                04. Xotira bazasini kengaytirish (Supabase)
              </strong>
              Serverless funksiyalar orasida uzoq muddatli xotira uchun{' '}
              <code className="font-mono">lib/memory-store.ts</code> dagi{' '}
              <code className="font-mono">MemoryStore</code> interfeysini Supabase jadvaliga almashtiring.
            </li>
          </ol>

          <div className="pt-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Webhookni curl bilan tekshirish
              </span>
              <button
                type="button"
                onClick={() => void handleCopy('curl', curlTestBlock)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {copiedId === 'curl' ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>Nusxalandi</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Nusxalash</span>
                  </>
                )}
              </button>
            </div>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              {curlTestBlock}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
