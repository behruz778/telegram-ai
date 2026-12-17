import type { ServerlessRequest, ServerlessResponse } from './webhook.ts';
import type { AgentConfig, TelegramUpdate } from '../lib/types.ts';
import { InMemorySlidingWindowStore } from '../lib/memory-store.ts';
import { processTelegramUpdate } from '../lib/bot-engine.ts';
import { appendActivityLog, sanitizeAgentConfig } from '../lib/runtime-state.ts';

const simulatorMemoryStore = new InMemorySlidingWindowStore(10);

interface SimulateBody {
  message?: string;
  mediaType?: 'sticker' | 'photo' | 'voice' | 'video' | 'document';
  sessionId?: string;
  config?: Partial<AgentConfig>;
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method Not Allowed' });
    return;
  }

  const body = (req.body ?? {}) as SimulateBody;
  const sessionId =
    typeof body.sessionId === 'string' && body.sessionId.trim()
      ? body.sessionId.trim().slice(0, 64)
      : 'local-sim';
  const numericUserId = Math.abs(
    sessionId.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7)
  ) || 1001;

  const config = sanitizeAgentConfig(body.config);
  const text = typeof body.message === 'string' ? body.message.trim() : '';
  const mediaType = body.mediaType;

  if (!text && !mediaType) {
    res.status(400).json({ ok: false, error: 'Simulyatsiya uchun xabar matni yoki media turi kiriting.' });
    return;
  }

  const baseMessage = {
    message_id: Date.now(),
    date: Math.floor(Date.now() / 1000),
    chat: { id: numericUserId, type: 'private' as const, first_name: 'Simulyator' },
    from: { id: numericUserId, first_name: 'Foydalanuvchi', username: 'local_tester' },
  };

  const update: TelegramUpdate = {
    update_id: Date.now(),
    message: mediaType
      ? {
          ...baseMessage,
          ...(mediaType === 'sticker' ? { sticker: { file_id: 'sim_sticker', emoji: '👋' } } : {}),
          ...(mediaType === 'photo' ? { photo: [{ file_id: 'sim_photo', width: 800, height: 600 }] } : {}),
          ...(mediaType === 'voice' ? { voice: { file_id: 'sim_voice', duration: 5 } } : {}),
          ...(mediaType === 'video' ? { video: { file_id: 'sim_video', duration: 8 } } : {}),
          ...(mediaType === 'document' ? { document: { file_id: 'sim_doc', file_name: 'hujjat.pdf' } } : {}),
        }
      : {
          ...baseMessage,
          text,
        },
  };

  const geminiApiKey = process.env.GEMINI_API_KEY ?? '';

  try {
    const result = await processTelegramUpdate({
      update,
      config,
      memoryStore: simulatorMemoryStore,
      geminiApiKey,
      sendToTelegram: false,
      onLog: appendActivityLog,
      source: 'simulator',
    });

    res.status(200).json({
      ok: true,
      replyText: result.replyText,
      chunks: result.chunks,
      latencyMs: result.latencyMs,
      memoryCount: result.memoryCount,
      commandOrType: result.commandOrType,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini API bilan bog‘lanishda xato';
    const isMissingKey = message.includes('GEMINI_API_KEY');
    res.status(isMissingKey ? 503 : 502).json({
      ok: false,
      error: isMissingKey
        ? 'GEMINI_API_KEY server muhitida topilmadi. Settings > Secrets panelida API kalitni sozlang.'
        : message,
    });
  }
}
