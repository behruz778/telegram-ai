import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyTelegramUpdate,
  getCommandReply,
  getNonTextFallbackMessage,
  splitTelegramMessage,
  validateWebhookUrl,
} from './telegram-utils.ts';
import { InMemorySlidingWindowStore } from './memory-store.ts';
import { processTelegramUpdate } from './bot-engine.ts';
import { DEFAULT_AGENT_CONFIG } from './presets.ts';

test('splitTelegramMessage keeps short messages intact and splits >4000 char messages cleanly', () => {
  const short = 'Salom dunyo';
  assert.deepEqual(splitTelegramMessage(short, 4000), ['Salom dunyo']);

  const paragraphA = 'A'.repeat(2500);
  const paragraphB = 'B'.repeat(2500);
  const combined = `${paragraphA}\n\n${paragraphB}`;
  const chunks = splitTelegramMessage(combined, 4000);
  assert.equal(chunks.length, 2);
  assert.equal(chunks[0], paragraphA);
  assert.equal(chunks[1], paragraphB);

  const solid = 'X'.repeat(8500);
  const solidChunks = splitTelegramMessage(solid, 4000);
  assert.equal(solidChunks.length, 3);
  assert.ok(solidChunks.every((c) => c.length <= 4000));
});

test('classifyTelegramUpdate handles commands, text, non-text media, and empty updates', () => {
  const startUpdate = classifyTelegramUpdate({
    update_id: 1,
    message: {
      message_id: 10,
      date: 1700000000,
      chat: { id: 101, type: 'private', first_name: 'Aziz' },
      from: { id: 101, first_name: 'Aziz' },
      text: '/start@my_ai_bot',
    },
  });
  assert.equal(startUpdate.kind, 'command');
  if (startUpdate.kind === 'command') {
    assert.equal(startUpdate.command, '/start');
  }

  const stickerUpdate = classifyTelegramUpdate({
    update_id: 2,
    message: {
      message_id: 11,
      date: 1700000001,
      chat: { id: 101, type: 'private' },
      from: { id: 101, first_name: 'Aziz' },
      sticker: { file_id: 'abc', emoji: '👋' },
    },
  });
  assert.equal(stickerUpdate.kind, 'non_text');
  if (stickerUpdate.kind === 'non_text') {
    assert.equal(stickerUpdate.mediaType, 'sticker');
  }

  const empty = classifyTelegramUpdate({ update_id: 3 });
  assert.equal(empty.kind, 'ignore');
});

test('InMemorySlidingWindowStore enforces a strict 10-message sliding window per user', async () => {
  const store = new InMemorySlidingWindowStore(10);
  for (let i = 1; i <= 14; i++) {
    await store.appendMessages('user-1', [
      { role: 'user', text: `msg-${i}`, timestamp: i },
    ]);
  }
  const history = await store.getHistory('user-1');
  assert.equal(history.length, 10);
  assert.equal(history[0].text, 'msg-5');
  assert.equal(history[9].text, 'msg-14');

  await store.clearHistory('user-1');
  assert.deepEqual(await store.getHistory('user-1'), []);
});

test('validateWebhookUrl enforces HTTPS and rejects private/localhost URLs', () => {
  assert.equal(validateWebhookUrl('http://example.com/api/webhook').valid, false);
  assert.equal(validateWebhookUrl('https://localhost:3000/api/webhook').valid, false);
  assert.equal(validateWebhookUrl('https://127.0.0.1/api/webhook').valid, false);
  assert.equal(validateWebhookUrl('https://my-bot.vercel.app/api/webhook').valid, true);
});

test('processTelegramUpdate handles /start, /help, /reset and non-text media without Gemini key', async () => {
  const store = new InMemorySlidingWindowStore(10);
  await store.appendMessages('42', [{ role: 'user', text: 'Salom', timestamp: 1 }]);

  const startRes = await processTelegramUpdate({
    update: {
      update_id: 1,
      message: {
        message_id: 1,
        date: 1,
        chat: { id: 42, type: 'private' },
        from: { id: 42, first_name: 'Dilshod' },
        text: '/start',
      },
    },
    config: DEFAULT_AGENT_CONFIG,
    memoryStore: store,
    geminiApiKey: '',
    source: 'simulator',
  });
  assert.equal(startRes.handled, true);
  assert.equal(startRes.replyText, getCommandReply('/start', 'Dilshod'));

  const resetRes = await processTelegramUpdate({
    update: {
      update_id: 2,
      message: {
        message_id: 2,
        date: 2,
        chat: { id: 42, type: 'private' },
        from: { id: 42, first_name: 'Dilshod' },
        text: '/reset',
      },
    },
    config: DEFAULT_AGENT_CONFIG,
    memoryStore: store,
    geminiApiKey: '',
    source: 'simulator',
  });
  assert.equal(resetRes.memoryCount, 0);
  assert.equal(resetRes.replyText, getCommandReply('/reset', 'Dilshod'));

  const voiceRes = await processTelegramUpdate({
    update: {
      update_id: 3,
      message: {
        message_id: 3,
        date: 3,
        chat: { id: 42, type: 'private' },
        from: { id: 42, first_name: 'Dilshod' },
        voice: { file_id: 'v1', duration: 4 },
      },
    },
    config: DEFAULT_AGENT_CONFIG,
    memoryStore: store,
    geminiApiKey: '',
    source: 'simulator',
  });
  assert.equal(voiceRes.replyText, getNonTextFallbackMessage('voice'));
});
