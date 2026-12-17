import type { TelegramMessage, TelegramUpdate } from './types.ts';

export type TelegramCommand = '/start' | '/reset' | '/help';

export type ClassifiedUpdate =
  | {
      kind: 'command';
      command: TelegramCommand;
      chatId: number;
      userId: string;
      firstName: string;
      text: string;
    }
  | {
      kind: 'text';
      chatId: number;
      userId: string;
      firstName: string;
      text: string;
    }
  | {
      kind: 'non_text';
      chatId: number;
      userId: string;
      firstName: string;
      mediaType: 'sticker' | 'photo' | 'voice' | 'video' | 'document' | 'other';
    }
  | { kind: 'ignore' };

export function detectMediaType(
  message: TelegramMessage
): 'sticker' | 'photo' | 'voice' | 'video' | 'document' | 'other' {
  if (message.sticker) return 'sticker';
  if (message.photo && message.photo.length > 0) return 'photo';
  if (message.voice || message.audio) return 'voice';
  if (message.video || message.video_note || message.animation) return 'video';
  if (message.document) return 'document';
  return 'other';
}

export function classifyTelegramUpdate(update: TelegramUpdate): ClassifiedUpdate {
  const message = update.message ?? update.edited_message;
  if (!message || !message.chat) {
    return { kind: 'ignore' };
  }

  const chatId = message.chat.id;
  const userId = String(message.from?.id ?? message.chat.id);
  const firstName = message.from?.first_name ?? message.chat.first_name ?? 'Foydalanuvchi';
  const rawText = typeof message.text === 'string' ? message.text.trim() : '';

  if (!rawText) {
    return {
      kind: 'non_text',
      chatId,
      userId,
      firstName,
      mediaType: detectMediaType(message),
    };
  }

  const firstToken = rawText.split(/\s+/)[0].split('@')[0].toLowerCase();
  if (firstToken === '/start' || firstToken === '/reset' || firstToken === '/help') {
    return {
      kind: 'command',
      command: firstToken,
      chatId,
      userId,
      firstName,
      text: rawText,
    };
  }

  return {
    kind: 'text',
    chatId,
    userId,
    firstName,
    text: rawText,
  };
}

export function getCommandReply(command: TelegramCommand, firstName = 'Foydalanuvchi'): string {
  switch (command) {
    case '/start':
      return [
        `Assalomu alaykum, ${firstName}!`,
        '',
        'Men Gemini AI asosida ishlovchi aqlli Telegram yordamchiman. Savolingizni yozing — suhbat kontekstini eslab qolgan holda javob beraman.',
        '',
        'Mavjud buyruqlar:',
        '/help — Yordam va imkoniyatlar',
        '/reset — Suhbat xotirasini tozalash',
      ].join('\n');
    case '/reset':
      return 'Suhbat tarixi tozalandi. Yangi mavzuda savol berishingiz mumkin.';
    case '/help':
      return [
        'Yordam bo‘limi:',
        '',
        '• Istalgan matnli savol yoki topshiriq yuboring.',
        '• Oxirgi 10 ta xabar suhbat xotirasida saqlanadi.',
        '• 4 000 belgidan uzun javoblar avtomatik qismlarga bo‘linadi.',
        '',
        'Buyruqlar: /start, /help, /reset',
      ].join('\n');
  }
}

export function getNonTextFallbackMessage(
  mediaType: 'sticker' | 'photo' | 'voice' | 'video' | 'document' | 'other'
): string {
  const labelMap: Record<typeof mediaType, string> = {
    sticker: 'Stiker',
    photo: 'Rasm',
    voice: 'Ovozli xabar',
    video: 'Video xabar',
    document: 'Hujjat',
    other: 'Ushbu turdagi xabar',
  };
  return `${labelMap[mediaType]} qabul qilindi, biroq hozircha men faqat matnli xabarlar bilan ishlay olaman. Iltimos, savolingizni matn ko‘rinishida yuboring.`;
}

/**
 * Splits messages longer than maxLength (default 4000 chars for Telegram's 4096 cap)
 * cleanly along paragraph, line, or word boundaries.
 */
export function splitTelegramMessage(text: string, maxLength = 4000): string[] {
  const normalized = text.trim();
  if (!normalized) return [];
  if (normalized.length <= maxLength) return [normalized];

  const chunks: string[] = [];
  let remaining = normalized;

  while (remaining.length > maxLength) {
    const window = remaining.slice(0, maxLength);
    let splitIdx = window.lastIndexOf('\n\n');
    if (splitIdx < Math.floor(maxLength * 0.4)) {
      splitIdx = window.lastIndexOf('\n');
    }
    if (splitIdx < Math.floor(maxLength * 0.4)) {
      splitIdx = window.lastIndexOf(' ');
    }
    if (splitIdx <= 0) {
      splitIdx = maxLength;
    }

    const chunk = remaining.slice(0, splitIdx).trim();
    if (chunk) chunks.push(chunk);
    remaining = remaining.slice(splitIdx).trimStart();
  }

  if (remaining.length > 0) {
    chunks.push(remaining);
  }

  return chunks;
}

/**
 * Validates that a Webhook URL uses HTTPS and does not target loopback/private network addresses.
 */
export function validateWebhookUrl(rawUrl: string): { valid: boolean; error?: string; normalizedUrl?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Webhook URL manzilini kiriting.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'URL formati noto‘g‘ri. Masalan: https://example.vercel.app/api/webhook' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'Telegram Webhook uchun faqat HTTPS manzili talab qilinadi.' };
  }

  const host = parsed.hostname.toLowerCase();
  const isPrivateHost =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '169.254.169.254' ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);

  if (isPrivateHost) {
    return {
      valid: false,
      error: 'Mahalliy (localhost/private IP) manzillar Telegram Webhook sifatida qabul qilinmaydi.',
    };
  }

  return { valid: true, normalizedUrl: parsed.toString() };
}
