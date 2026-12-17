export type GeminiModelId =
  | 'gemini-4-hydrogen'
  | 'gemini-3.5-flash-lite'
  | 'gemini-2.5-flash'
  | 'gemini-2.5-pro';

export interface AgentConfig {
  model: GeminiModelId;
  temperature: number;
  systemPrompt: string;
}

export interface TelegramUser {
  id: number;
  is_bot?: boolean;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

export interface TelegramChat {
  id: number;
  type: 'private' | 'group' | 'supergroup' | 'channel';
  title?: string;
  username?: string;
  first_name?: string;
}

export interface TelegramMessage {
  message_id: number;
  from?: TelegramUser;
  chat: TelegramChat;
  date: number;
  text?: string;
  sticker?: { file_id: string; emoji?: string };
  photo?: Array<{ file_id: string; width: number; height: number }>;
  voice?: { file_id: string; duration: number };
  audio?: { file_id: string; duration: number };
  video?: { file_id: string; duration: number };
  video_note?: { file_id: string };
  document?: { file_id: string; file_name?: string };
  animation?: { file_id: string };
  location?: { latitude: number; longitude: number };
  contact?: { phone_number: string; first_name: string };
  caption?: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  edited_message?: TelegramMessage;
}

export interface TelegramWebhookInfo {
  url: string;
  has_custom_certificate: boolean;
  pending_update_count: number;
  ip_address?: string;
  last_error_date?: number;
  last_error_message?: string;
  last_synchronization_error_date?: number;
  max_connections?: number;
  allowed_updates?: string[];
}

export interface TelegramApiResponse<T = unknown> {
  ok: boolean;
  result?: T;
  description?: string;
  error_code?: number;
}

export interface MemoryMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

/**
 * Clean abstraction for per-user conversation memory.
 * Swap InMemorySlidingWindowStore for a SupabaseMemoryStore implementing this interface.
 */
export interface MemoryStore {
  getHistory(userId: string): Promise<MemoryMessage[]>;
  appendMessages(userId: string, messages: MemoryMessage[]): Promise<MemoryMessage[]>;
  clearHistory(userId: string): Promise<void>;
  getWindowSize(): number;
}

export type ActivitySource = 'webhook' | 'simulator' | 'webhook-manager';
export type ActivityStatus = 'success' | 'error';

export interface ActivityLogEntry {
  id: string;
  timestamp: number;
  source: ActivitySource;
  userId: string;
  commandOrType: string;
  status: ActivityStatus;
  latencyMs: number;
  model: string;
  messagePreview: string;
  errorMessage?: string;
}

export interface PromptPreset {
  id: 'support' | 'sales' | 'writer';
  title: string;
  subtitle: string;
  prompt: string;
}

export interface SimulatorChatMessage {
  id: string;
  role: 'user' | 'bot' | 'system';
  text: string;
  timestamp: number;
  chunks?: string[];
  latencyMs?: number;
  isError?: boolean;
  mediaLabel?: string;
}

export interface BotProfile {
  id: string;
  name: string;
  botToken: string;
  webhookUrl: string;
  config: AgentConfig;
  messages: SimulatorChatMessage[];
  createdAt: number;
}
