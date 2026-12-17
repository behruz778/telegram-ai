import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Eraser, Image as ImageIcon, Mic, Send, Smile } from 'lucide-react';
import type { AgentConfig, SimulatorChatMessage } from '../../lib/types.ts';

interface TelegramSimulatorProps {
  config: AgentConfig;
  messages: SimulatorChatMessage[];
  onChangeMessages: (updater: (prev: SimulatorChatMessage[]) => SimulatorChatMessage[]) => void;
  sessionId: string;
  onActivityLogged: () => void;
}

export function TelegramSimulator({
  config,
  messages,
  onChangeMessages,
  sessionId,
  onActivityLogged,
}: TelegramSimulatorProps) {
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [memoryCount, setMemoryCount] = useState(0);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const sendPayload = async (payload: {
    message?: string;
    mediaType?: 'sticker' | 'photo' | 'voice';
    displayUserText: string;
    mediaLabel?: string;
  }) => {
    if (isTyping) return;
    setErrorBanner(null);

    const userMsg: SimulatorChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: payload.displayUserText,
      timestamp: Date.now(),
      mediaLabel: payload.mediaLabel,
    };
    onChangeMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    try {
      const response = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: payload.message,
          mediaType: payload.mediaType,
          sessionId,
          config,
        }),
      });

      const data = (await response.json()) as {
        ok: boolean;
        replyText?: string;
        chunks?: string[];
        latencyMs?: number;
        memoryCount?: number;
        error?: string;
      };

      if (!response.ok || !data.ok) {
        const errMsg = data.error || 'Javob olishda xatolik yuz berdi.';
        setErrorBanner(errMsg);
        onChangeMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            role: 'bot',
            text: errMsg,
            timestamp: Date.now(),
            isError: true,
          },
        ]);
      } else {
        if (typeof data.memoryCount === 'number') {
          setMemoryCount(data.memoryCount);
        }
        onChangeMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            role: 'bot',
            text: data.replyText ?? '',
            chunks: data.chunks,
            latencyMs: data.latencyMs,
            timestamp: Date.now(),
          },
        ]);
      }
    } catch {
      const msg = 'Server bilan aloqa uzildi. Qaytadan urinib ko‘ring.';
      setErrorBanner(msg);
      onChangeMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: 'bot',
          text: msg,
          timestamp: Date.now(),
          isError: true,
        },
      ]);
    } finally {
      setIsTyping(false);
      onActivityLogged();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput('');
    void sendPayload({ message: trimmed, displayUserText: trimmed });
  };

  const handleQuickCommand = (cmd: '/start' | '/help' | '/reset') => {
    void sendPayload({ message: cmd, displayUserText: cmd });
  };

  const handleMediaTest = (mediaType: 'sticker' | 'photo' | 'voice', label: string) => {
    void sendPayload({
      mediaType,
      displayUserText: label,
      mediaLabel: mediaType,
    });
  };

  const handleClearChat = () => {
    setErrorBanner(null);
    onChangeMessages(() => []);
    void sendPayload({ message: '/reset', displayUserText: '/reset' });
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });

  return (
    <section
      aria-labelledby="simulator-heading"
      className="flex h-[620px] lg:h-[680px] flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#131924]"
    >
      {/* Simulator Telegram Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 id="simulator-heading" className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              Jonli Telegram Simulyatori
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{isTyping ? 'yozmoqda...' : 'tayyor'}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{config.model}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>Xotira: {memoryCount} / 10</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleClearChat}
          disabled={isTyping}
          aria-label="Suhbatni va xotirani tozalash"
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 whitespace-nowrap shrink-0 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tozalash</span>
        </button>
      </div>

      {/* Quick Commands & Non-Text Test Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-4 py-2 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex items-center gap-1.5">
          {(['/start', '/help', '/reset'] as const).map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => handleQuickCommand(cmd)}
              disabled={isTyping}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-medium text-slate-700 transition-colors hover:border-sky-300 hover:text-sky-700 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-sky-500/60 dark:hover:text-sky-300"
            >
              {cmd}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleMediaTest('sticker', '[Stiker yuborildi]')}
            disabled={isTyping}
            aria-label="Stiker yuborishni sinash"
            title="Stiker fallback sinovi"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Smile className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Stiker</span>
          </button>
          <button
            type="button"
            onClick={() => handleMediaTest('photo', '[Rasm yuborildi]')}
            disabled={isTyping}
            aria-label="Rasm yuborishni sinash"
            title="Rasm fallback sinovi"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Rasm</span>
          </button>
          <button
            type="button"
            onClick={() => handleMediaTest('voice', '[Ovozli xabar yuborildi]')}
            disabled={isTyping}
            aria-label="Ovozli xabar yuborishni sinash"
            title="Ovozli xabar fallback sinovi"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Mic className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ovoz</span>
          </button>
        </div>
      </div>

      {/* Chat Viewport */}
      <div
        ref={scrollRef}
        data-testid="simulator-messages"
        className="flex-1 space-y-3 overflow-y-auto bg-[#EEF2F6] p-4 dark:bg-[#0D111A]"
      >
        {messages.length === 0 && !isTyping && (
          <div className="mx-auto my-10 max-w-xs rounded-xl border border-slate-200/80 bg-white/80 p-4 text-center dark:border-slate-800 dark:bg-[#151C28]">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Simulyator suhbati bo‘sh
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              System Prompt va Gemini javoblarini tekshirish uchun xabar yozing yoki yuqoridagi{' '}
              <code className="font-mono text-sky-600 dark:text-sky-400">/start</code> tugmasini bosing.
            </p>
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                  isUser
                    ? 'rounded-br-sm bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                    : msg.isError
                      ? 'rounded-bl-sm border border-red-300 bg-red-50 text-red-900 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-200'
                      : 'rounded-bl-sm border border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#18202E] dark:text-slate-100'
                }`}
              >
                {msg.isError && (
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>API xatosi</span>
                  </div>
                )}
                {msg.text}
                <div
                  className={`mt-1.5 flex items-center justify-end gap-2 text-[10px] tabular-nums ${
                    isUser
                      ? 'text-sky-100 dark:text-slate-800'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {msg.chunks && msg.chunks.length > 1 && <span>{msg.chunks.length} qism</span>}
                  {typeof msg.latencyMs === 'number' && <span>{msg.latencyMs} ms</span>}
                  <span>{formatTime(msg.timestamp)}</span>
                </div>
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-start">
            <div className="rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#18202E] dark:text-slate-400">
              Gemini javob tayyorlamoqda (typing...)
            </div>
          </div>
        )}
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="border-t border-red-200 bg-red-50 px-4 py-2 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          {errorBanner}
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#131924] rounded-b-xl"
      >
        <label htmlFor="simulator-message-input" className="sr-only">
          Botga xabar yozish
        </label>
        <input
          id="simulator-message-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Xabar yozing (masalan: Salom, xizmatlar haqida ma‘lumot bering)..."
          disabled={isTyping}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:bg-slate-900"
        />
        <button
          type="submit"
          disabled={isTyping || !input.trim()}
          aria-label="Xabar yuborish"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-sky-600 px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-sky-700 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Yuborish</span>
        </button>
      </form>
    </section>
  );
}
