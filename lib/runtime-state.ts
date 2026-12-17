import type { ActivityLogEntry, AgentConfig, GeminiModelId } from './types.ts';
import { DEFAULT_AGENT_CONFIG } from './presets.ts';

const MAX_LOGS = 120;

const ALLOWED_MODELS: readonly GeminiModelId[] = [
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-pro',
];

function parseEnvModel(val: string | undefined): GeminiModelId {
  if (val && ALLOWED_MODELS.includes(val as GeminiModelId)) {
    return val as GeminiModelId;
  }
  return 'gemini-4-hydrogen';
}

function parseEnvTemperature(val: string | undefined): number {
  const num = Number(val);
  if (Number.isFinite(num) && num >= 0 && num <= 2) {
    return num;
  }
  return DEFAULT_AGENT_CONFIG.temperature;
}

let serverConfig: AgentConfig = {
  model: parseEnvModel(process.env.AGENT_MODEL),
  temperature: parseEnvTemperature(process.env.AGENT_TEMPERATURE),
  systemPrompt: process.env.AGENT_SYSTEM_PROMPT?.trim() || DEFAULT_AGENT_CONFIG.systemPrompt,
};

const activityLogs: ActivityLogEntry[] = [];

export function getServerAgentConfig(): AgentConfig {
  return { ...serverConfig };
}

export function sanitizeAgentConfig(input: Partial<AgentConfig> | undefined): AgentConfig {
  const base = getServerAgentConfig();
  if (!input || typeof input !== 'object') {
    return base;
  }

  const model: GeminiModelId =
    typeof input.model === 'string' && ALLOWED_MODELS.includes(input.model as GeminiModelId)
      ? (input.model as GeminiModelId)
      : base.model;

  const rawTemp = typeof input.temperature === 'number' ? input.temperature : base.temperature;
  const temperature = Math.min(2, Math.max(0, Math.round(rawTemp * 10) / 10));

  const systemPrompt =
    typeof input.systemPrompt === 'string' && input.systemPrompt.trim().length > 0
      ? input.systemPrompt.slice(0, 8000)
      : base.systemPrompt;

  return { model, temperature, systemPrompt };
}

export function updateServerAgentConfig(input: Partial<AgentConfig>): AgentConfig {
  serverConfig = sanitizeAgentConfig(input);
  return getServerAgentConfig();
}

export function appendActivityLog(entry: ActivityLogEntry): void {
  activityLogs.unshift(entry);
  if (activityLogs.length > MAX_LOGS) {
    activityLogs.length = MAX_LOGS;
  }
}

export function getActivityLogs(): ActivityLogEntry[] {
  return [...activityLogs];
}

export function clearActivityLogs(): void {
  activityLogs.length = 0;
}
