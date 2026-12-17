import type { AgentConfig, BotProfile, SimulatorChatMessage } from '../../lib/types.ts';
import { DEFAULT_AGENT_CONFIG } from '../../lib/presets.ts';

const KEYS = {
  AGENT_CONFIG: 'teleagent.config.v1',
  BOT_TOKEN: 'teleagent.localBotToken.v1',
  WEBHOOK_URL: 'teleagent.webhookUrl.v1',
  SIMULATOR_CHAT: 'teleagent.simChat.v1',
  SIMULATOR_SESSION: 'teleagent.simSessionId.v1',
  BOT_PROFILES: 'teleagent.bots.v1',
  ACTIVE_BOT_ID: 'teleagent.activeBotId.v1',
  THEME: 'teleagent.theme.v1',
} as const;

const VALID_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-pro',
]);

function normalizeAgentConfig(parsed: Partial<AgentConfig> | undefined): AgentConfig {
  if (!parsed) return { ...DEFAULT_AGENT_CONFIG };
  return {
    model:
      typeof parsed.model === 'string' && VALID_MODELS.has(parsed.model)
        ? (parsed.model as AgentConfig['model'])
        : DEFAULT_AGENT_CONFIG.model,
    temperature:
      typeof parsed.temperature === 'number' && parsed.temperature >= 0 && parsed.temperature <= 2
        ? parsed.temperature
        : DEFAULT_AGENT_CONFIG.temperature,
    systemPrompt:
      typeof parsed.systemPrompt === 'string' && parsed.systemPrompt.trim()
        ? parsed.systemPrompt
        : DEFAULT_AGENT_CONFIG.systemPrompt,
  };
}

export function loadAgentConfig(): AgentConfig {
  try {
    const raw = localStorage.getItem(KEYS.AGENT_CONFIG);
    if (!raw) return DEFAULT_AGENT_CONFIG;
    return normalizeAgentConfig(JSON.parse(raw) as Partial<AgentConfig>);
  } catch {
    return DEFAULT_AGENT_CONFIG;
  }
}

export function loadLocalBotToken(): string {
  try {
    return localStorage.getItem(KEYS.BOT_TOKEN) ?? '';
  } catch {
    return '';
  }
}

export function loadWebhookUrl(): string {
  try {
    return localStorage.getItem(KEYS.WEBHOOK_URL) ?? '';
  } catch {
    return '';
  }
}

export function loadSimulatorChat(): SimulatorChatMessage[] {
  try {
    const raw = localStorage.getItem(KEYS.SIMULATOR_CHAT);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SimulatorChatMessage[];
    return Array.isArray(parsed) ? parsed.slice(-40) : [];
  } catch {
    return [];
  }
}

export function createDefaultBotProfile(overrides?: Partial<BotProfile>): BotProfile {
  return {
    id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: 'Asosiy Bot',
    botToken: '',
    webhookUrl: '',
    config: { ...DEFAULT_AGENT_CONFIG },
    messages: [],
    createdAt: Date.now(),
    ...overrides,
  };
}

export function loadBotProfiles(): BotProfile[] {
  try {
    const raw = localStorage.getItem(KEYS.BOT_PROFILES);
    if (raw) {
      const parsed = JSON.parse(raw) as BotProfile[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((b) => ({
          id: String(b.id || `bot-${Date.now()}`),
          name: typeof b.name === 'string' && b.name.trim() ? b.name.trim() : 'Telegram Bot',
          botToken: typeof b.botToken === 'string' ? b.botToken : '',
          webhookUrl: typeof b.webhookUrl === 'string' ? b.webhookUrl : '',
          config: normalizeAgentConfig(b.config),
          messages: Array.isArray(b.messages) ? b.messages.slice(-40) : [],
          createdAt: typeof b.createdAt === 'number' ? b.createdAt : Date.now(),
        }));
      }
    }
  } catch {
    // Fallback to migration
  }

  // Migrate single-bot v1 keys cleanly
  const migrated = createDefaultBotProfile({
    id: 'bot-default',
    name: 'Asosiy Bot',
    botToken: loadLocalBotToken(),
    webhookUrl: loadWebhookUrl(),
    config: loadAgentConfig(),
    messages: loadSimulatorChat(),
  });
  return [migrated];
}

export function saveBotProfiles(profiles: BotProfile[]): void {
  try {
    const trimmed = profiles.map((p) => ({
      ...p,
      messages: p.messages.slice(-40),
    }));
    localStorage.setItem(KEYS.BOT_PROFILES, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadActiveBotId(profiles: BotProfile[]): string {
  try {
    const saved = localStorage.getItem(KEYS.ACTIVE_BOT_ID);
    if (saved && profiles.some((p) => p.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore
  }
  return profiles[0]?.id ?? 'bot-default';
}

export function saveActiveBotId(botId: string): void {
  try {
    localStorage.setItem(KEYS.ACTIVE_BOT_ID, botId);
  } catch {
    // Ignore
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(KEYS.THEME);
    if (saved === 'dark' || saved === 'light') return saved;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(KEYS.THEME, theme);
  } catch {
    // Ignore
  }
}
