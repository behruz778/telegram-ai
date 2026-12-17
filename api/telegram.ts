import type { ServerlessRequest, ServerlessResponse } from './webhook.ts';
import {
  deleteTelegramWebhook,
  getTelegramWebhookInfo,
  setTelegramWebhook,
} from '../lib/telegram-client.ts';
import { validateWebhookUrl } from '../lib/telegram-utils.ts';
import { appendActivityLog } from '../lib/runtime-state.ts';

interface TelegramActionBody {
  action?: 'set' | 'info' | 'delete';
  botToken?: string;
  webhookUrl?: string;
  dropPendingUpdates?: boolean;
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method Not Allowed' });
    return;
  }

  const startedAt = Date.now();
  const body = (req.body ?? {}) as TelegramActionBody;
  const action = body.action;

  if (action !== 'set' && action !== 'info' && action !== 'delete') {
    res.status(400).json({ ok: false, error: 'Noto‘g‘ri webhook amali.' });
    return;
  }

  const token =
    (typeof body.botToken === 'string' && body.botToken.trim()) ||
    process.env.TELEGRAM_BOT_TOKEN ||
    '';

  if (!token) {
    res.status(400).json({
      ok: false,
      error: 'TELEGRAM_BOT_TOKEN topilmadi. Tokenni kiriting yoki server .env muhitida sozlang.',
    });
    return;
  }

  try {
    if (action === 'set') {
      const check = validateWebhookUrl(body.webhookUrl ?? '');
      if (!check.valid || !check.normalizedUrl) {
        res.status(400).json({ ok: false, error: check.error });
        return;
      }

      const result = await setTelegramWebhook(token, check.normalizedUrl);
      appendActivityLog({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: Date.now(),
        source: 'webhook-manager',
        userId: 'admin',
        commandOrType: 'setWebhook',
        status: result.ok ? 'success' : 'error',
        latencyMs: Date.now() - startedAt,
        model: 'telegram-api',
        messagePreview: check.normalizedUrl,
        errorMessage: result.ok ? undefined : result.description,
      });

      res.status(result.ok ? 200 : 400).json(result);
      return;
    }

    if (action === 'info') {
      const result = await getTelegramWebhookInfo(token);
      appendActivityLog({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: Date.now(),
        source: 'webhook-manager',
        userId: 'admin',
        commandOrType: 'getWebhookInfo',
        status: result.ok ? 'success' : 'error',
        latencyMs: Date.now() - startedAt,
        model: 'telegram-api',
        messagePreview: result.result?.url || 'Webhook ulanmagan',
        errorMessage: result.ok ? undefined : result.description,
      });

      res.status(result.ok ? 200 : 400).json(result);
      return;
    }

    const result = await deleteTelegramWebhook(token, Boolean(body.dropPendingUpdates));
    appendActivityLog({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
      source: 'webhook-manager',
      userId: 'admin',
      commandOrType: 'deleteWebhook',
      status: result.ok ? 'success' : 'error',
      latencyMs: Date.now() - startedAt,
      model: 'telegram-api',
      messagePreview: 'Webhook o‘chirildi',
      errorMessage: result.ok ? undefined : result.description,
    });

    res.status(result.ok ? 200 : 400).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Telegram Bot API bilan bog‘lanishda xato';
    appendActivityLog({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
      source: 'webhook-manager',
      userId: 'admin',
      commandOrType: action,
      status: 'error',
      latencyMs: Date.now() - startedAt,
      model: 'telegram-api',
      messagePreview: action,
      errorMessage: message,
    });
    res.status(502).json({ ok: false, error: message });
  }
}
