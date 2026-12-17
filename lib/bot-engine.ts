import { GoogleGenAI } from '@google/genai';
import type {
  ActivityLogEntry,
  AgentConfig,
  MemoryMessage,
  MemoryStore,
  TelegramUpdate,
} from './types.ts';
import {
  classifyTelegramUpdate,
  getCommandReply,
  getNonTextFallbackMessage,
  splitTelegramMessage,
} from './telegram-utils.ts';
import { sendChatAction, sendMessageWithFallback } from './telegram-client.ts';

export interface ProcessResult {
  handled: boolean;
  replyText: string;
  chunks: string[];
  latencyMs: number;
  memoryCount: number;
  commandOrType: string;
  usedPlainFallback?: boolean;
}

export async function generateAgentReply(params: {
  geminiApiKey: string;
  config: AgentConfig;
  history: MemoryMessage[];
  userText: string;
}): Promise<string> {
  const { geminiApiKey, config, history, userText } = params;
  if (!geminiApiKey.trim()) {
    throw new Error('GEMINI_API_KEY server muhitida sozlanmagan.');
  }

  const ai = new GoogleGenAI({
    apiKey: geminiApiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const inputSteps = [
    ...history.map((m) =>
      m.role === 'user'
        ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: m.text }] }
        : { type: 'model_output' as const, content: [{ type: 'text' as const, text: m.text }] }
    ),
    { type: 'user_input' as const, content: [{ type: 'text' as const, text: userText }] },
  ];

  const model = config.model || 'gemini-4-hydrogen';
  const temp = Number.isFinite(config.temperature) ? config.temperature : 0.7;
  const isGemini4 = model.startsWith('gemini-4-');
  const thinkingLevel = temp < 0.4 ? 'low' : temp > 1.2 ? 'high' : 'medium';

  const interaction = await ai.interactions.create({
    model,
    input: inputSteps,
    system_instruction: config.systemPrompt || undefined,
    generation_config: isGemini4
      ? { thinking_level: thinkingLevel }
      : { temperature: temp },
    store: false,
  });

  const reply = interaction.output_text?.trim();
  if (!reply) {
    throw new Error('Gemini bo‘sh javob qaytardi.');
  }

  return reply;
}

export async function processTelegramUpdate(params: {
  update: TelegramUpdate;
  config: AgentConfig;
  memoryStore: MemoryStore;
  geminiApiKey: string;
  telegramToken?: string;
  sendToTelegram?: boolean;
  onLog?: (entry: ActivityLogEntry) => void;
  source?: 'webhook' | 'simulator';
}): Promise<ProcessResult> {
  const startedAt = Date.now();
  const {
    update,
    config,
    memoryStore,
    geminiApiKey,
    telegramToken,
    sendToTelegram = false,
    onLog,
    source = 'webhook',
  } = params;

  const classified = classifyTelegramUpdate(update);
  if (classified.kind === 'ignore') {
    return {
      handled: false,
      replyText: '',
      chunks: [],
      latencyMs: Date.now() - startedAt,
      memoryCount: 0,
      commandOrType: 'ignored',
    };
  }

  const { chatId, userId, firstName } = classified;

  const emitLog = (
    commandOrType: string,
    status: 'success' | 'error',
    messagePreview: string,
    errorMessage?: string
  ) => {
    if (!onLog) return;
    onLog({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
      source,
      userId,
      commandOrType,
      status,
      latencyMs: Date.now() - startedAt,
      model: config.model,
      messagePreview: messagePreview.slice(0, 120),
      errorMessage,
    });
  };

  try {
    let replyText = '';
    let commandOrType = 'text';

    if (classified.kind === 'command') {
      commandOrType = classified.command;
      if (classified.command === '/reset') {
        await memoryStore.clearHistory(userId);
      }
      replyText = getCommandReply(classified.command, firstName);
    } else if (classified.kind === 'non_text') {
      commandOrType = `media:${classified.mediaType}`;
      replyText = getNonTextFallbackMessage(classified.mediaType);
    } else {
      commandOrType = 'chat';
      if (sendToTelegram && telegramToken) {
        await sendChatAction(telegramToken, chatId, 'typing');
      }

      const history = await memoryStore.getHistory(userId);
      replyText = await generateAgentReply({
        geminiApiKey,
        config,
        history,
        userText: classified.text,
      });

      const now = Date.now();
      await memoryStore.appendMessages(userId, [
        { role: 'user', text: classified.text, timestamp: now },
        { role: 'model', text: replyText, timestamp: now + 1 },
      ]);
    }

    const chunks = splitTelegramMessage(replyText, 4000);
    let usedPlainFallback = false;

    if (sendToTelegram && telegramToken) {
      const sendRes = await sendMessageWithFallback(telegramToken, chatId, replyText);
      usedPlainFallback = sendRes.usedPlainFallback;
    }

    const currentHistory = await memoryStore.getHistory(userId);
    const previewText =
      classified.kind === 'non_text'
        ? `[${classified.mediaType}] -> ${replyText}`
        : `${classified.text} -> ${replyText}`;

    emitLog(commandOrType, 'success', previewText);

    return {
      handled: true,
      replyText,
      chunks,
      latencyMs: Date.now() - startedAt,
      memoryCount: currentHistory.length,
      commandOrType,
      usedPlainFallback,
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Noma‘lum server xatosi';
    const previewText = classified.kind === 'text' ? classified.text : classified.kind;
    emitLog(classified.kind === 'command' ? classified.command : 'chat', 'error', previewText, errorMessage);
    throw err;
  }
}
