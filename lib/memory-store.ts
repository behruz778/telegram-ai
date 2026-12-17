import type { MemoryMessage, MemoryStore } from './types.ts';

/**
 * Sliding-window conversation memory store (default: last 10 messages per user).
 * Designed behind the MemoryStore interface so it can be replaced with a Supabase table adapter:
 *
 *   // Supabase swap example:
 *   // class SupabaseMemoryStore implements MemoryStore {
 *   //   async getHistory(userId) { return supabase.from('chat_memory')... }
 *   //   async appendMessages(userId, msgs) { ... }
 *   //   async clearHistory(userId) { ... }
 *   // }
 */
export class InMemorySlidingWindowStore implements MemoryStore {
  private readonly store = new Map<string, MemoryMessage[]>();
  private readonly maxMessages: number;

  constructor(maxMessages = 10) {
    this.maxMessages = Math.max(1, maxMessages);
  }

  getWindowSize(): number {
    return this.maxMessages;
  }

  async getHistory(userId: string): Promise<MemoryMessage[]> {
    const existing = this.store.get(userId) ?? [];
    return existing.slice(-this.maxMessages);
  }

  async appendMessages(userId: string, messages: MemoryMessage[]): Promise<MemoryMessage[]> {
    const existing = this.store.get(userId) ?? [];
    const combined = [...existing, ...messages].slice(-this.maxMessages);
    this.store.set(userId, combined);
    return combined;
  }

  async clearHistory(userId: string): Promise<void> {
    this.store.delete(userId);
  }

  getActiveUserCount(): number {
    return this.store.size;
  }
}

export const defaultMemoryStore = new InMemorySlidingWindowStore(10);
