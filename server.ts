import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import webhookHandler from './api/webhook.ts';
import simulateHandler from './api/simulate.ts';
import telegramHandler from './api/telegram.ts';
import {
  clearActivityLogs,
  getActivityLogs,
  getServerAgentConfig,
  updateServerAgentConfig,
} from './lib/runtime-state.ts';
import { defaultMemoryStore } from './lib/memory-store.ts';
import type { ServerlessRequest, ServerlessResponse } from './api/webhook.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  // Vercel-compatible API routes
  app.all('/api/webhook', (req, res) => {
    void webhookHandler(req as unknown as ServerlessRequest, res as unknown as ServerlessResponse);
  });

  app.post('/api/simulate', (req, res) => {
    void simulateHandler(req as unknown as ServerlessRequest, res as unknown as ServerlessResponse);
  });

  app.post('/api/telegram', (req, res) => {
    void telegramHandler(req as unknown as ServerlessRequest, res as unknown as ServerlessResponse);
  });

  // Dashboard config & logs endpoints
  app.get('/api/config', (_req, res) => {
    res.json({
      ok: true,
      config: getServerAgentConfig(),
      env: {
        hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY),
        hasServerTelegramToken: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      },
      memoryWindow: defaultMemoryStore.getWindowSize(),
      activeUsers: defaultMemoryStore.getActiveUserCount(),
    });
  });

  app.put('/api/config', (req, res) => {
    const updated = updateServerAgentConfig(req.body ?? {});
    res.json({ ok: true, config: updated });
  });

  app.get('/api/logs', (_req, res) => {
    res.json({ ok: true, logs: getActivityLogs() });
  });

  app.delete('/api/logs', (_req, res) => {
    clearActivityLogs();
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TeleAgent Studio server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
