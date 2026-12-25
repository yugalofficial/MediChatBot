import { useCallback, useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ChatWorkspace } from './components/ChatWorkspace';
import { HistoryView } from './components/HistoryView';
import { KnowledgeBaseView } from './components/KnowledgeBaseView';
import { DocumentLibraryView } from './components/DocumentLibraryView';
import { SettingsView } from './components/SettingsView';
import { AboutView } from './components/AboutView';
import { ConfirmModal, ToastBanner, type ToastMessage } from './components/ConfirmModal';
import type {
  ActiveView,
  ChatMessage,
  Conversation,
  HealthStatus,
  KnowledgeBaseStats,
  SourcePassage,
} from './types/medichat';

const STORAGE_KEYS = {
  conversations: 'medichat_conversations_v1',
  theme: 'medichat_theme_v1',
  topK: 'medichat_topk_v1',
  timestamps: 'medichat_timestamps_v1',
};

function loadStoredConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.conversations);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as Conversation[]) : [];
  } catch {
    return [];
  }
}

function buildTitleFromPrompt(prompt: string): string {
  const cleaned = prompt.trim().replace(/\s+/g, ' ');
  return cleaned.length > 44 ? `${cleaned.slice(0, 44).trim()}…` : cleaned;
}

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('chat');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark';
    } catch {
      return false;
    }
  });

  const [showTimestamps, setShowTimestamps] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.timestamps);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [topK, setTopK] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(STORAGE_KEYS.topK));
      return Number.isFinite(saved) && saved >= 1 && saved <= 6 ? saved : 3;
    } catch {
      return 3;
    }
  });

  const [conversations, setConversations] = useState<Conversation[]>(loadStoredConversations);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(() => {
    const initial = loadStoredConversations();
    return initial.length > 0 ? initial[0].id : null;
  });

  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState<'retrieving' | 'generating'>('retrieving');

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [stats, setStats] = useState<KnowledgeBaseStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [kbPrefillQuery, setKbPrefillQuery] = useState('');
  const [docBrowseTarget, setDocBrowseTarget] = useState<{ source: string; page: number } | null>(
    null
  );

  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.topK, String(topK));
    } catch {
      // Ignore storage errors
    }
  }, [topK]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.timestamps, String(showTimestamps));
    } catch {
      // Ignore storage errors
    }
  }, [showTimestamps]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.conversations, JSON.stringify(conversations));
    } catch {
      // Ignore storage errors
    }
  }, [conversations]);

  const fetchBackendStatus = useCallback(async (showToastOnSuccess = false) => {
    setStatsLoading(true);
    try {
      const [healthRes, statsRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/stats'),
      ]);
      if (healthRes.ok) {
        const healthData = (await healthRes.json()) as HealthStatus;
        setHealth(healthData);
      }
      if (statsRes.ok) {
        const statsData = (await statsRes.json()) as KnowledgeBaseStats;
        setStats(statsData);
      }
      if (showToastOnSuccess) {
        notify('Knowledge base status refreshed.');
      }
    } catch {
      if (showToastOnSuccess) {
        notify('Unable to reach server status endpoint.', 'error');
      }
    } finally {
      setStatsLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void fetchBackendStatus(false);
  }, [fetchBackendStatus]);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? null;

  function handleNewConversation() {
    setActiveConversationId(null);
    setActiveView('chat');
  }

  function handleSelectConversation(id: string) {
    setActiveConversationId(id);
    setActiveView('chat');
  }

  function handleRenameConversation(id: string, newTitle: string) {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title: newTitle } : c))
    );
    notify('Conversation renamed.');
  }

  function confirmDeleteConversation() {
    if (!deleteTarget) return;
    setConversations((prev) => prev.filter((c) => c.id !== deleteTarget.id));
    if (activeConversationId === deleteTarget.id) {
      setActiveConversationId(null);
    }
    setDeleteTarget(null);
    notify('Conversation deleted.');
  }

  function confirmClearAll() {
    setConversations([]);
    setActiveConversationId(null);
    setClearAllOpen(false);
    notify('All local conversations cleared.');
  }

  async function handleSendMessage(rawPrompt: string) {
    const prompt = rawPrompt.trim();
    if (!prompt || isLoading) return;

    const nowIso = new Date().toISOString();
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: prompt,
      timestamp: nowIso,
    };

    let targetConvId = activeConversationId;
    if (!targetConvId || !conversations.some((c) => c.id === targetConvId)) {
      const newConvId = `conv-${Date.now()}`;
      const newConv: Conversation = {
        id: newConvId,
        title: buildTitleFromPrompt(prompt),
        createdAt: nowIso,
        updatedAt: nowIso,
        messages: [userMessage],
      };
      targetConvId = newConvId;
      setConversations((prev) => [newConv, ...prev]);
      setActiveConversationId(newConvId);
    } else {
      setConversations((prev) =>
        prev
          .map((c) =>
            c.id === targetConvId
              ? {
                  ...c,
                  updatedAt: nowIso,
                  messages: [...c.messages, userMessage],
                }
              : c
          )
          .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      );
    }

    setActiveView('chat');
    setIsLoading(true);
    setLoadingStage('retrieving');

    const stageTimer = window.setTimeout(() => {
      setLoadingStage('generating');
    }, 600);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, topK }),
      });

      const data = (await response.json()) as {
        result?: string;
        formattedResponse?: string;
        latencyMs?: number;
        provider?: string;
        sourceDocuments?: SourcePassage[];
        code?: string;
        error?: string;
      };

      if (!response.ok || !data.result) {
        const errMsg = data.error || `Request failed with status ${response.status}`;
        if (data.code === 'LLM_KEY_MISSING') {
          const missingKeyMsg: ChatMessage = {
            id: `key-missing-${Date.now()}`,
            role: 'assistant',
            content: errMsg,
            errorText: errMsg,
            failedQuery: prompt,
            timestamp: new Date().toISOString(),
            sourceDocuments: data.sourceDocuments ?? [],
            status: 'key_missing',
          };
          setConversations((prev) =>
            prev.map((c) =>
              c.id === targetConvId
                ? {
                    ...c,
                    updatedAt: missingKeyMsg.timestamp,
                    messages: [...c.messages, missingKeyMsg],
                  }
                : c
            )
          );
          return;
        }
        throw new Error(errMsg);
      }

      const answerText = data.result.trim();
      const isNoContext =
        answerText.includes('do not contain enough information') ||
        answerText.includes('I can answer questions related to the provided medical information');

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: answerText,
        timestamp: new Date().toISOString(),
        latencyMs: data.latencyMs,
        provider: data.provider,
        sourceDocuments: data.sourceDocuments ?? [],
        status: isNoContext ? 'no_context' : 'ok',
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                updatedAt: assistantMessage.timestamp,
                messages: [...c.messages, assistantMessage],
              }
            : c
        )
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: message,
        errorText: message,
        failedQuery: prompt,
        timestamp: new Date().toISOString(),
        status: 'error',
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                updatedAt: errorMessage.timestamp,
                messages: [...c.messages, errorMessage],
              }
            : c
        )
      );
    } finally {
      window.clearTimeout(stageTimer);
      setIsLoading(false);
    }
  }

  function handleInspectPage(source: string, page: number) {
    setDocBrowseTarget({ source, page });
    setActiveView('documents');
  }

  function handleSearchCorpusFallback(query: string) {
    setKbPrefillQuery(query);
    setActiveView('kb');
  }

  function handleCopyText(text: string) {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
    notify('Copied response to clipboard.');
  }

  return (
    <div className="flex min-h-screen bg-[#F6F9FC] text-[#172B4D] dark:bg-[#0B1623] dark:text-slate-100">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onNewConversation={handleNewConversation}
        onSelectConversation={handleSelectConversation}
        onRenameConversation={handleRenameConversation}
        onRequestDeleteConversation={(conv) => setDeleteTarget(conv)}
        health={health}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onOpenHelp={() => setActiveView('about')}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activeView={activeView}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebarCollapse={() => setSidebarCollapsed((prev) => !prev)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-5 lg:p-6">
          {activeView === 'chat' && (
            <ChatWorkspace
              conversation={activeConversation}
              isLoading={isLoading}
              loadingStage={loadingStage}
              topK={topK}
              showTimestamps={showTimestamps}
              stats={stats}
              statsLoading={statsLoading}
              health={health}
              onSendMessage={(p) => void handleSendMessage(p)}
              onNewConversation={handleNewConversation}
              onNavigateView={setActiveView}
              onRefreshKb={() => void fetchBackendStatus(true)}
              onInspectPage={handleInspectPage}
              onSearchCorpusFallback={handleSearchCorpusFallback}
              onCopyText={handleCopyText}
            />
          )}

          {activeView === 'history' && (
            <HistoryView
              conversations={conversations}
              activeConversationId={activeConversationId}
              onSelectConversation={handleSelectConversation}
              onNewConversation={handleNewConversation}
              onRenameConversation={handleRenameConversation}
              onRequestDeleteConversation={(conv) => setDeleteTarget(conv)}
              onRequestClearAll={() => setClearAllOpen(true)}
            />
          )}

          {activeView === 'kb' && (
            <KnowledgeBaseView
              stats={stats}
              statsLoading={statsLoading}
              health={health}
              topK={topK}
              onChangeTopK={setTopK}
              onRefresh={() => void fetchBackendStatus(true)}
              onInspectPage={handleInspectPage}
              initialSearchQuery={kbPrefillQuery}
            />
          )}

          {activeView === 'documents' && (
            <DocumentLibraryView
              stats={stats}
              initialBrowseTarget={docBrowseTarget}
              onClearBrowseTarget={() => setDocBrowseTarget(null)}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              isDark={isDark}
              onToggleTheme={() => setIsDark((prev) => !prev)}
              showTimestamps={showTimestamps}
              onToggleTimestamps={() => setShowTimestamps((prev) => !prev)}
              topK={topK}
              onChangeTopK={setTopK}
              health={health}
              stats={stats}
              conversationCount={conversations.length}
              onRequestClearAll={() => setClearAllOpen(true)}
            />
          )}

          {activeView === 'about' && (
            <AboutView onStartChat={() => setActiveView('chat')} />
          )}
        </main>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Conversation?"
        description={`This will permanently remove "${deleteTarget?.title ?? ''}" from this browser's local history.`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDeleteConversation}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        isOpen={clearAllOpen}
        title="Clear All Conversations?"
        description={`This will permanently remove all ${conversations.length} saved conversation${conversations.length === 1 ? '' : 's'} from this browser.`}
        confirmLabel="Clear All"
        destructive
        onConfirm={confirmClearAll}
        onCancel={() => setClearAllOpen(false)}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
