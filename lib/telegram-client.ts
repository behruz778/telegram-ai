import type { TelegramApiResponse, TelegramWebhookInfo } from './types.ts';
import { splitTelegramMessage } from './telegram-utils.ts';

const TELEGRAM_API_BASE = 'https://api.telegram.org';

async function callTelegramApi<T>(
  botToken: string,
  method: string,
  payload?: Record<string, unknown>
): Promise<TelegramApiResponse<T>> {
  const token = botToken.trim();
  if (!token) {
    throw new Error('TELEGRAM_BOT_TOKEN kiritilmagan.');
  }

  const endpoint = `${TELEGRAM_API_BASE}/bot${encodeURIComponent(token)}/${method}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload ? JSON.stringify(payload) : undefined,
  });

  const data = (await response.json()) as TelegramApiResponse<T>;
  return data;
}

export async function sendChatAction(
  botToken: string,
  chatId: number | string,
  action: 'typing' = 'typing'
): Promise<void> {
  try {
    await callTelegramApi(botToken, 'sendChatAction', {
      chat_id: chatId,
      action,
    });
  } catch {
    // Non-fatal UX signal
  }
}

/**
 * Splits messages > 4000 chars and sends each chunk with Markdown.
 * If Telegram rejects formatted Markdown (400 / parse error), automatically retries as plain text.
 */
export async function sendMessageWithFallback(
  botToken: string,
  chatId: number | string,
  text: string
): Promise<{ chunksSent: number; usedPlainFallback: boolean }> {
  const chunks = splitTelegramMessage(text, 4000);
  let usedPlainFallback = false;

  for (const chunk of chunks) {
    const formatted = await callTelegramApi(botToken, 'sendMessage', {
      chat_id: chatId,
      text: chunk,
      parse_mode: 'Markdown',
    });

    if (!formatted.ok) {
      usedPlainFallback = true;
      const plain = await callTelegramApi(botToken, 'sendMessage', {
        chat_id: chatId,
        text: chunk,
      });
      if (!plain.ok) {
        throw new Error(plain.description || `Telegram sendMessage xatosi (${plain.error_code ?? 'unknown'})`);
      }
    }
  }

  return { chunksSent: chunks.length, usedPlainFallback };
}

export async function setTelegramWebhook(
  botToken: string,
  url: string
): Promise<TelegramApiResponse<boolean>> {
  return callTelegramApi<boolean>(botToken, 'setWebhook', {
    url,
    allowed_updates: ['message', 'edited_message'],
  });
}

export async function getTelegramWebhookInfo(
  botToken: string
): Promise<TelegramApiResponse<TelegramWebhookInfo>> {
  return callTelegramApi<TelegramWebhookInfo>(botToken, 'getWebhookInfo');
}

export async function deleteTelegramWebhook(
  botToken: string,
  dropPendingUpdates = false
): Promise<TelegramApiResponse<boolean>> {
  return callTelegramApi<boolean>(botToken, 'deleteWebhook', {
    drop_pending_updates: dropPendingUpdates,
  });
}
