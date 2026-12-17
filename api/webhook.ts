import type { IncomingMessage, ServerResponse } from 'node:http';
import type { TelegramUpdate } from '../lib/types.ts';
import { defaultMemoryStore } from '../lib/memory-store.ts';
import { processTelegramUpdate } from '../lib/bot-engine.ts';
import { appendActivityLog, getServerAgentConfig } from '../lib/runtime-state.ts';

export interface ServerlessRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

export interface ServerlessResponse extends ServerResponse {
  status(code: number): ServerlessResponse;
  json(payload: unknown): void;
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse): Promise<void> {
  if (req.method === 'GET') {
    const config = getServerAgentConfig();
    res.status(200).json({
      ok: true,
      service: 'telegram-webhook',
      model: config.model,
      memoryWindow: defaultMemoryStore.getWindowSize(),
      configured: {
        geminiApiKey: Boolean(process.env.GEMINI_API_KEY),
        telegramBotToken: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      },
    });
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method Not Allowed' });
    return;
  }

  const update = req.body as TelegramUpdate | undefined;
  if (!update || typeof update !== 'object' || typeof update.update_id !== 'number') {
    res.status(400).json({ ok: false, error: 'Noto‘g‘ri Telegram Update JSON formati.' });
    return;
  }

  const geminiApiKey = process.env.GEMINI_API_KEY ?? '';
  const telegramToken = process.env.TELEGRAM_BOT_TOKEN ?? '';

  try {
    const result = await processTelegramUpdate({
      update,
      config: getServerAgentConfig(),
      memoryStore: defaultMemoryStore,
      geminiApiKey,
      telegramToken,
      sendToTelegram: Boolean(telegramToken),
      onLog: appendActivityLog,
      source: 'webhook',
    });

    res.status(200).json({
      ok: true,
      handled: result.handled,
      chunksSent: result.chunks.length,
      latencyMs: result.latencyMs,
      commandOrType: result.commandOrType,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Webhook qayta ishlashda xato';
    // Return 200 to Telegram so failed updates do not trigger endless webhook retry loops
    res.status(200).json({
      ok: false,
      error: message,
    });
  }
}
