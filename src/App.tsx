import { useCallback, useEffect, useState } from 'react';
import type {
  ActivityLogEntry,
  AgentConfig,
  BotProfile,
  GeminiModelId,
  SimulatorChatMessage,
} from '../lib/types.ts';
import { DEFAULT_AGENT_CONFIG } from '../lib/presets.ts';
import { TopBar, type NavTab } from './components/TopBar.tsx';
import { AgentConfigPanel } from './components/AgentConfigPanel.tsx';
import { TelegramSimulator } from './components/TelegramSimulator.tsx';
import { WebhookManager } from './components/WebhookManager.tsx';
import { ActivityLogsView } from './components/ActivityLogsView.tsx';
import { DeploymentGuideView } from './components/DeploymentGuideView.tsx';
import { AddBotModal } from './components/AddBotModal.tsx';
import {
  createDefaultBotProfile,
  loadActiveBotId,
  loadBotProfiles,
  loadTheme,
  saveActiveBotId,
  saveBotProfiles,
  saveTheme,
} from './utils/storage.ts';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('workspace');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [bots, setBots] = useState<BotProfile[]>(() => loadBotProfiles());
  const [activeBotId, setActiveBotId] = useState<string>(() => loadActiveBotId(loadBotProfiles()));
  const [isAddBotOpen, setIsAddBotOpen] = useState(false);

  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [serverEnvStatus, setServerEnvStatus] = useState({
    hasServerGeminiKey: false,
    hasServerTelegramToken: false,
  });

  const activeBot = bots.find((b) => b.id === activeBotId) ?? bots[0];

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveBotProfiles(bots);
  }, [bots]);

  useEffect(() => {
    if (activeBot) {
      saveActiveBotId(activeBot.id);
    }
  }, [activeBot]);

  const updateActiveBot = useCallback(
    (updater: (bot: BotProfile) => BotProfile) => {
      setBots((prev) =>
        prev.map((bot) => (bot.id === activeBot.id ? updater(bot) : bot))
      );
    },
    [activeBot.id]
  );

  const handleConfigChange = useCallback(
    (nextConfig: AgentConfig) => {
      updateActiveBot((bot) => ({ ...bot, config: nextConfig }));
    },
    [updateActiveBot]
  );

  const handleBotTokenChange = useCallback(
    (botToken: string) => {
      updateActiveBot((bot) => ({ ...bot, botToken }));
    },
    [updateActiveBot]
  );

  const handleWebhookUrlChange = useCallback(
    (webhookUrl: string) => {
      updateActiveBot((bot) => ({ ...bot, webhookUrl }));
    },
    [updateActiveBot]
  );

  const handleMessagesChange = useCallback(
    (updater: (prev: SimulatorChatMessage[]) => SimulatorChatMessage[]) => {
      updateActiveBot((bot) => ({ ...bot, messages: updater(bot.messages) }));
    },
    [updateActiveBot]
  );

  const fetchLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const res = await fetch('/api/logs');
      if (res.ok) {
        const data = (await res.json()) as { ok: boolean; logs?: ActivityLogEntry[] };
        if (data.ok && Array.isArray(data.logs)) {
          setLogs(data.logs);
        }
      }
    } catch {
      // Ignore transient network failures
    } finally {
      setLogsLoading(false);
    }
  }, []);

  useEffect(() => {
    const loadServerStatus = async () => {
      try {
        const res = await fetch('/api/config');
        if (res.ok) {
          const data = (await res.json()) as {
            ok: boolean;
            env?: { hasServerGeminiKey: boolean; hasServerTelegramToken: boolean };
          };
          if (data.ok && data.env) {
            setServerEnvStatus(data.env);
          }
        }
      } catch {
        // Ignore
      }
    };
    void loadServerStatus();
    void fetchLogs();
  }, [fetchLogs]);

  const syncConfigToServer = async (configToSync: AgentConfig) => {
    setIsSaving(true);
    setSaveFeedback(null);
    try {
      const res = await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(configToSync),
      });
      if (res.ok) {
        setSaveFeedback('Saqlandi va webhookga ulandi');
      } else {
        setSaveFeedback('Brauzerda saqlandi');
      }
    } catch {
      setSaveFeedback('Brauzerda saqlandi');
    } finally {
      setIsSaving(false);
      setTimeout(() => setSaveFeedback(null), 3000);
    }
  };

  const handleSaveConfig = async () => {
    saveBotProfiles(bots);
    await syncConfigToServer(activeBot.config);
  };

  const handleSelectBot = (botId: string) => {
    const target = bots.find((b) => b.id === botId);
    if (!target) return;
    setActiveBotId(target.id);
    void syncConfigToServer(target.config);
  };

  const handleCreateBot = (input: {
    name: string;
    botToken: string;
    model: GeminiModelId;
    systemPrompt: string;
  }) => {
    const created = createDefaultBotProfile({
      name: input.name,
      botToken: input.botToken,
      config: {
        ...DEFAULT_AGENT_CONFIG,
        model: input.model,
        systemPrompt: input.systemPrompt,
      },
    });
    setBots((prev) => [...prev, created]);
    setActiveBotId(created.id);
    void syncConfigToServer(created.config);
  };

  const handleDeleteBot = (botId: string) => {
    if (bots.length <= 1) return;
    const remaining = bots.filter((b) => b.id !== botId);
    setBots(remaining);
    if (activeBotId === botId && remaining[0]) {
      setActiveBotId(remaining[0].id);
      void syncConfigToServer(remaining[0].config);
    }
  };

  const handleClearLogs = async () => {
    try {
      await fetch('/api/logs', { method: 'DELETE' });
      setLogs([]);
    } catch {
      // Ignore
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F5F5F7] text-slate-900 dark:bg-[#0B0F17] dark:text-slate-100">
      <TopBar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          if (tab === 'logs') {
            void fetchLogs();
          }
        }}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'workspace' && (
          <div className="grid gap-6 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col">
              <AgentConfigPanel
                bots={bots}
                activeBotId={activeBot.id}
                onSelectBot={handleSelectBot}
                onOpenAddBot={() => setIsAddBotOpen(true)}
                onDeleteBot={handleDeleteBot}
                config={activeBot.config}
                onChangeConfig={handleConfigChange}
                botToken={activeBot.botToken}
                onChangeBotToken={handleBotTokenChange}
                onSaveConfig={handleSaveConfig}
                isSaving={isSaving}
                saveFeedback={saveFeedback}
                serverEnvStatus={serverEnvStatus}
                onGoToDeploy={() => setActiveTab('deploy')}
              />
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <TelegramSimulator
                config={activeBot.config}
                messages={activeBot.messages}
                onChangeMessages={handleMessagesChange}
                sessionId={`sim-${activeBot.id}`}
                onActivityLogged={() => void fetchLogs()}
              />
            </div>
          </div>
        )}

        {activeTab === 'webhook' && (
          <WebhookManager
            activeBotName={activeBot.name}
            onOpenAddBot={() => setIsAddBotOpen(true)}
            botToken={activeBot.botToken}
            onChangeBotToken={handleBotTokenChange}
            webhookUrl={activeBot.webhookUrl}
            onChangeWebhookUrl={handleWebhookUrlChange}
            hasServerTelegramToken={serverEnvStatus.hasServerTelegramToken}
            onActivityLogged={() => void fetchLogs()}
          />
        )}

        {activeTab === 'logs' && (
          <ActivityLogsView
            logs={logs}
            isLoading={logsLoading}
            onRefresh={fetchLogs}
            onClear={handleClearLogs}
          />
        )}

        {activeTab === 'deploy' && <DeploymentGuideView config={activeBot.config} />}
      </main>

      <AddBotModal
        isOpen={isAddBotOpen}
        onClose={() => setIsAddBotOpen(false)}
        onCreateBot={handleCreateBot}
      />
    </div>
  );
}
