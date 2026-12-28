import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Menu } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { ChatWorkspace } from './components/ChatWorkspace';
import { ConfirmModal, ToastBanner, type ToastMessage } from './components/ConfirmModal';
import type { VoiceAnswerResult } from './components/VoiceOrbModal';

const HistoryView = lazy(() =>
  import('./components/HistoryView').then((m) => ({ default: m.HistoryView }))
);
const KnowledgeBaseView = lazy(() =>
  import('./components/KnowledgeBaseView').then((m) => ({ default: m.KnowledgeBaseView }))
);
const DocumentLibraryView = lazy(() =>
  import('./components/DocumentLibraryView').then((m) => ({ default: m.DocumentLibraryView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const AboutView = lazy(() =>
  import('./components/AboutView').then((m) => ({ default: m.AboutView }))
);
const VoiceOrbModal = lazy(() =>
  import('./components/VoiceOrbModal').then((m) => ({ default: m.VoiceOrbModal }))
);
import { fetchHealthAndStats, sendChatQuery } from './services/api';
import type {
  ActiveView,
  ChatMessage,
  Conversation,
  HealthStatus,
  KnowledgeBaseStats,
  PreferredProvider,
  SourcePassage,
} from './types/medichat';

const STORAGE_KEYS = {
  conversations: 'medichat_conversations_v1',
  topK: 'medichat_topk_v1',
  timestamps: 'medichat_timestamps_v1',
  provider: 'medichat_provider_v1',
};

function loadStoredProvider(): PreferredProvider {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.provider);
    if (val === 'gemini' || val === 'groq' || val === 'grok' || val === 'auto') {
      return val;
    }
    return 'auto';
  } catch {
    return 'auto';
  }
}

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => {
    updateCallbackDone: Promise<void>;
    finished: Promise<void>;
  };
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

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function runWithViewTransition(update: () => void): Promise<void> {
  const doc = document as ViewTransitionDoc;
  if (typeof doc.startViewTransition === 'function' && !prefersReducedMotion()) {
    try {
      const vt = doc.startViewTransition(() => {
        flushSync(update);
      });
      return vt.updateCallbackDone.then(
        () => undefined,
        () => undefined
      );
    } catch {
      update();
      return Promise.resolve();
    }
  }
  update();
  return Promise.resolve();
}

function buildFallbackFollowUps(prompt: string, passages: SourcePassage[]): string[] {
  const clean = prompt.trim().replace(/[?.!]+$/, '');
  const topic = clean.length > 36 ? clean.slice(0, 36).trim() : clean;
  const firstPage = passages.find((p) => typeof p.page === 'number')?.page;
  const list: string[] = [];
  if (topic) {
    list.push(`What are the symptoms or indicators related to ${topic}?`);
    list.push(`Summarize key risk factors or causes mentioned for ${topic}.`);
  }
  if (typeof firstPage === 'number') {
    list.push(`What else appears on page ${firstPage + 1} of the reference PDF?`);
  }
  return list.slice(0, 3);
}

function formatKeylessRetrievalMarkdown(
  notice: string,
  passages: SourcePassage[]
): { markdown: string; deduped: SourcePassage[] } {
  const seen = new Set<string>();
  const deduped: SourcePassage[] = [];
  for (const p of passages) {
    const key = `${p.source}::${p.page ?? 'na'}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(p);
  }

  if (deduped.length === 0) {
    return {
      markdown:
        '### Out of Syllabus\n\n> **Out of syllabus — please share the relevant knowledge base PDF.** No matching passages were found in the indexed medical document for that question. Please share the relevant knowledge base PDF or ask about a topic covered in the indexed reference.',
      deduped,
    };
  }

  const lines = [
    `> **Passage Retrieval Mode:** ${notice}`,
    '',
    '### Verified PDF Excerpts (In Sequence)',
    '',
  ];

  deduped.forEach((p, idx) => {
    const num = idx + 1;
    const pageText = typeof p.page === 'number' ? `Page ${p.page + 1}` : 'Page N/A';
    const compactExcerpt = p.excerpt
      .replace(/-\s*\r?\n\s*/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const clipped =
      compactExcerpt.length > 360
        ? `${compactExcerpt.slice(0, 360).trim()}…`
        : compactExcerpt;
    lines.push(`${num}. **${p.source} · ${pageText}:** ${clipped} [${num}]`);
  });

  return { markdown: lines.join('\n'), deduped };
}

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('chat');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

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

  const [preferredProvider, setPreferredProvider] = useState<PreferredProvider>(loadStoredProvider);

  const [conversations, setConversations] = useState<Conversation[]>(loadStoredConversations);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(() => {
    const initial = loadStoredConversations();
    return initial.length > 0 ? initial[0].id : null;
  });

  const [isThinking, setIsThinking] = useState(false);
  const [liveThinkingText, setLiveThinkingText] = useState('');
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [stopSignal, setStopSignal] = useState(0);

  const requestSeqRef = useRef(0);
  const activeTargetConvRef = useRef<string | null>(null);
  const thinkingTimerRef = useRef<number | null>(null);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [stats, setStats] = useState<KnowledgeBaseStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [kbPrefillQuery, setKbPrefillQuery] = useState('');
  const [docBrowseTarget, setDocBrowseTarget] = useState<{ source: string; page: number } | null>(
    null
  );

  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const isBusy = isThinking || streamingMessageId !== null;

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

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
      localStorage.setItem(STORAGE_KEYS.provider, preferredProvider);
    } catch {
      // Ignore storage errors
    }
  }, [preferredProvider]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.conversations, JSON.stringify(conversations));
    } catch {
      // Ignore storage errors
    }
  }, [conversations]);

  const fetchBackendStatus = useCallback(
    async (showToastOnSuccess = false) => {
      setStatsLoading(true);
      try {
        const { health: healthData, stats: statsData, mode } = await fetchHealthAndStats();
        setHealth(healthData);
        setStats(statsData);
        if (showToastOnSuccess) {
          notify(
            mode === 'static'
              ? 'In-browser knowledge base index refreshed.'
              : 'Knowledge base status refreshed.'
          );
        }
      } catch {
        if (showToastOnSuccess) {
          notify('Unable to load knowledge base index.', 'error');
        }
      } finally {
        setStatsLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    void fetchBackendStatus(false);
  }, [fetchBackendStatus]);

  useEffect(() => {
    return () => {
      if (thinkingTimerRef.current !== null) {
        window.clearTimeout(thinkingTimerRef.current);
      }
    };
  }, []);

  const activeConversation = conversations.find((c) => c.id === activeConversationId) ?? null;

  function cancelPendingRequest() {
    requestSeqRef.current += 1;
    if (thinkingTimerRef.current !== null) {
      window.clearTimeout(thinkingTimerRef.current);
      thinkingTimerRef.current = null;
    }
  }

  function handleStop() {
    if (isThinking) {
      const targetConvId = activeTargetConvRef.current;
      cancelPendingRequest();
      setIsThinking(false);
      setLiveThinkingText('');
      if (targetConvId) {
        const stoppedMsg: ChatMessage = {
          id: `stopped-${Date.now()}`,
          role: 'assistant',
          content: '',
          timestamp: new Date().toISOString(),
          stopped: true,
          status: 'ok',
        };
        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetConvId
              ? { ...c, updatedAt: stoppedMsg.timestamp, messages: [...c.messages, stoppedMsg] }
              : c
          )
        );
      }
      return;
    }
    if (streamingMessageId !== null) {
      setStopSignal((s) => s + 1);
    }
  }

  const handleStreamComplete = useCallback((messageId: string, stopped: boolean) => {
    setStreamingMessageId((curr) => (curr === messageId ? null : curr));
    if (stopped) {
      setConversations((prev) =>
        prev.map((c) => ({
          ...c,
          messages: c.messages.map((m) => (m.id === messageId ? { ...m, stopped: true } : m)),
        }))
      );
    }
  }, []);

  function handleNewConversation() {
    cancelPendingRequest();
    setIsThinking(false);
    setStreamingMessageId(null);
    setLiveThinkingText('');
    const wasInChatWithMessages =
      activeView === 'chat' && (activeConversation?.messages.length ?? 0) > 0;
    if (wasInChatWithMessages) {
      void runWithViewTransition(() => {
        setActiveConversationId(null);
        setActiveView('chat');
      });
    } else {
      setActiveConversationId(null);
      setActiveView('chat');
    }
  }

  function handleSelectConversation(id: string) {
    cancelPendingRequest();
    setIsThinking(false);
    setStreamingMessageId(null);
    setLiveThinkingText('');
    setActiveConversationId(id);
    setActiveView('chat');
  }

  function handleRenameConversation(id: string, newTitle: string) {
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, title: newTitle } : c)));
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
    cancelPendingRequest();
    setIsThinking(false);
    setStreamingMessageId(null);
    setConversations([]);
    setActiveConversationId(null);
    setClearAllOpen(false);
    notify('All local conversations cleared.');
  }

  async function handleSendMessage(rawPrompt: string) {
    const prompt = rawPrompt.trim();
    if (!prompt || isBusy) return;

    const nowIso = new Date().toISOString();
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: prompt,
      timestamp: nowIso,
    };

    const existingConv =
      activeConversationId && conversations.some((c) => c.id === activeConversationId)
        ? conversations.find((c) => c.id === activeConversationId) ?? null
        : null;

    const isFirstQuestion = !existingConv || existingConv.messages.length === 0;
    const targetConvId = existingConv ? existingConv.id : `conv-${Date.now()}`;
    activeTargetConvRef.current = targetConvId;

    const commitUserMessage = () => {
      if (!existingConv) {
        const newConv: Conversation = {
          id: targetConvId,
          title: buildTitleFromPrompt(prompt),
          createdAt: nowIso,
          updatedAt: nowIso,
          messages: [userMessage],
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(targetConvId);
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
    };

    // Glide the composer down before starting retrieval so messages stay strictly ordered
    if (isFirstQuestion) {
      await runWithViewTransition(commitUserMessage);
    } else {
      commitUserMessage();
    }

    const reqId = ++requestSeqRef.current;
    const startedAt = performance.now();
    const shortQuery = prompt.length > 48 ? `${prompt.slice(0, 48).trim()}…` : prompt;
    const chunkLabel = stats ? stats.totalChunks.toLocaleString() : 'indexed';
    const step1 = `Searching ${chunkLabel} indexed passages for "${shortQuery}"`;
    const thoughtSteps: string[] = [step1];

    setIsThinking(true);
    setLiveThinkingText(step1);

    try {
      const response = await sendChatQuery(prompt, topK, preferredProvider);
      if (requestSeqRef.current !== reqId) return;

      const sourceList: SourcePassage[] =
        'sourceDocuments' in response && Array.isArray(response.sourceDocuments)
          ? response.sourceDocuments
          : [];
      const pageCount = new Set(
        sourceList.map((s) => `${s.source}::${s.page ?? 'na'}`)
      ).size;
      const step2 =
        pageCount > 0
          ? `Found ${pageCount} matching page${pageCount === 1 ? '' : 's'} with citations`
          : 'No matching reference pages found';
      thoughtSteps.push(step2);

      // Update live shimmer briefly so the reader sees step 2 before folding into disclosure
      if (!prefersReducedMotion()) {
        setLiveThinkingText(step2);
        await new Promise<void>((resolve) => {
          thinkingTimerRef.current = window.setTimeout(() => {
            thinkingTimerRef.current = null;
            resolve();
          }, 420);
        });
        if (requestSeqRef.current !== reqId) return;
      }

      const elapsedMs = Math.max(100, Math.round(performance.now() - startedAt));

      if (!response.ok) {
        if (response.code === 'LLM_KEY_MISSING' || response.code === 'STATIC_HOSTING') {
          const { markdown, deduped } = formatKeylessRetrievalMarkdown(
            response.error,
            sourceList
          );
          const msgId = `key-missing-${Date.now()}`;
          const noticeMsg: ChatMessage = {
            id: msgId,
            role: 'assistant',
            content: markdown,
            failedQuery: prompt,
            timestamp: new Date().toISOString(),
            sourceDocuments: deduped,
            followUps: buildFallbackFollowUps(prompt, deduped),
            thoughtSteps,
            thoughtDurationMs: elapsedMs,
            status: 'key_missing',
          };
          setIsThinking(false);
          setLiveThinkingText('');
          setStreamingMessageId(msgId);
          setConversations((prev) =>
            prev.map((c) =>
              c.id === targetConvId
                ? {
                    ...c,
                    updatedAt: noticeMsg.timestamp,
                    messages: [...c.messages, noticeMsg],
                  }
                : c
            )
          );
          return;
        }
        throw new Error(response.error);
      }

      const answerText = response.result.trim();
      const isNoContext =
        answerText.includes('do not contain enough information') ||
        answerText.includes('I can answer questions related to the provided medical information');

      const msgId = `assistant-${Date.now()}`;
      const assistantMessage: ChatMessage = {
        id: msgId,
        role: 'assistant',
        content: answerText,
        timestamp: new Date().toISOString(),
        latencyMs: response.latencyMs,
        provider: response.provider,
        sourceDocuments: sourceList,
        followUps: response.followUps ?? [],
        thoughtSteps,
        thoughtDurationMs: elapsedMs,
        status: isNoContext ? 'no_context' : 'ok',
      };

      setIsThinking(false);
      setLiveThinkingText('');
      setStreamingMessageId(msgId);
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
      if (requestSeqRef.current !== reqId) return;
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
      setIsThinking(false);
      setLiveThinkingText('');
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
    notify('Copied to clipboard.');
  }

  const handleSendVoiceQuestion = useCallback(
    async (rawPrompt: string): Promise<VoiceAnswerResult> => {
      const prompt = rawPrompt.trim();
      if (!prompt) {
        return { answer: '', sources: [], error: 'Please provide a question.' };
      }

      const nowIso = new Date().toISOString();
      const userMessage: ChatMessage = {
        id: `user-voice-${Date.now()}`,
        role: 'user',
        content: prompt,
        timestamp: nowIso,
      };

      const existingConv =
        activeConversationId && conversations.some((c) => c.id === activeConversationId)
          ? conversations.find((c) => c.id === activeConversationId) ?? null
          : null;
      const targetConvId = existingConv ? existingConv.id : `conv-voice-${Date.now()}`;

      if (!existingConv) {
        const newConv: Conversation = {
          id: targetConvId,
          title: buildTitleFromPrompt(prompt),
          createdAt: nowIso,
          updatedAt: nowIso,
          messages: [userMessage],
        };
        setConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(targetConvId);
      } else {
        setConversations((prev) =>
          prev
            .map((c) =>
              c.id === targetConvId
                ? { ...c, updatedAt: nowIso, messages: [...c.messages, userMessage] }
                : c
            )
            .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        );
      }
      setActiveView('chat');

      const startedAt = performance.now();
      try {
        const response = await sendChatQuery(prompt, topK, preferredProvider);
        const sourceList: SourcePassage[] =
          'sourceDocuments' in response && Array.isArray(response.sourceDocuments)
            ? response.sourceDocuments
            : [];
        const elapsedMs = Math.max(100, Math.round(performance.now() - startedAt));

        if (!response.ok) {
          if (response.code === 'LLM_KEY_MISSING' || response.code === 'STATIC_HOSTING') {
            const { markdown, deduped } = formatKeylessRetrievalMarkdown(
              response.error,
              sourceList
            );
            const msg: ChatMessage = {
              id: `assistant-voice-${Date.now()}`,
              role: 'assistant',
              content: markdown,
              failedQuery: prompt,
              timestamp: new Date().toISOString(),
              sourceDocuments: deduped,
              thoughtSteps: ['Transcribed voice question', `Retrieved ${deduped.length} matching source passages`],
              thoughtDurationMs: elapsedMs,
              status: 'key_missing',
            };
            setConversations((prev) =>
              prev.map((c) =>
                c.id === targetConvId
                  ? { ...c, updatedAt: msg.timestamp, messages: [...c.messages, msg] }
                  : c
              )
            );
            const firstExcerpt = deduped[0]?.excerpt
              ? deduped[0].excerpt.replace(/\s+/g, ' ').trim().slice(0, 320)
              : response.error;
            const speakText =
              deduped.length > 0
                ? `Here is the closest passage from page ${(deduped[0].page ?? 0) + 1}. ${firstExcerpt}`
                : response.error;
            return { answer: speakText, sources: deduped, isKeyMissing: true };
          }
          throw new Error(response.error);
        }

        const answerText = response.result.trim();
        const msg: ChatMessage = {
          id: `assistant-voice-${Date.now()}`,
          role: 'assistant',
          content: answerText,
          timestamp: new Date().toISOString(),
          latencyMs: response.latencyMs,
          provider: response.provider,
          sourceDocuments: sourceList,
          followUps: response.followUps ?? [],
          thoughtSteps: ['Transcribed voice question', 'Synthesized grounded answer'],
          thoughtDurationMs: elapsedMs,
          status: 'ok',
        };
        setConversations((prev) =>
          prev.map((c) =>
            c.id === targetConvId
              ? { ...c, updatedAt: msg.timestamp, messages: [...c.messages, msg] }
              : c
          )
        );
        return { answer: answerText, sources: sourceList };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return { answer: '', sources: [], error: message };
      }
    },
    [activeConversationId, conversations, preferredProvider, topK]
  );

  return (
    <>
      {/* Ambient blurred violet/rose discs + film grain */}
      <div className="ambient-layer" aria-hidden="true">
        <div className="ambient-disc ambient-disc-violet" />
        <div className="ambient-disc ambient-disc-rose" />
      </div>
      <div className="film-grain" aria-hidden="true" />

      <div className={`app${isBusy ? ' busy' : ''}`}>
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
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main className="relative h-[100dvh] min-w-0 overflow-hidden">
          {activeView === 'chat' ? (
            <ChatWorkspace
              conversation={activeConversation}
              isThinking={isThinking}
              liveThinkingText={liveThinkingText}
              streamingMessageId={streamingMessageId}
              stopSignal={stopSignal}
              showTimestamps={showTimestamps}
              stats={stats}
              health={health}
              onSendMessage={(p) => void handleSendMessage(p)}
              onStop={handleStop}
              onStreamComplete={handleStreamComplete}
              onInspectPage={handleInspectPage}
              onSearchCorpusFallback={handleSearchCorpusFallback}
              onCopyText={handleCopyText}
              onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
              onOpenVoice={() => setVoiceOpen(true)}
            />
          ) : (
            <div className="quiet-scroll h-full overflow-y-auto overflow-x-hidden px-4 pb-[calc(32px+env(safe-area-inset-bottom))] pt-[calc(14px+env(safe-area-inset-top))] sm:px-8 sm:pt-8">
              <div key={activeView} className="view-enter mx-auto w-full max-w-[1040px]">
                {/* Mobile drawer button for secondary views */}
                <div className="mb-4 flex items-center min-[820px]:hidden">
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(true)}
                    aria-label="Open navigation menu"
                    className="glass-surface inline-flex h-9 w-9 items-center justify-center rounded-xl text-[rgba(242,242,245,0.84)] hover:text-[#F2F2F5]"
                  >
                    <Menu className="h-4 w-4" />
                  </button>
                </div>

                <Suspense
                  fallback={
                    <div className="space-y-4 py-2">
                      <div className="skeleton-shimmer h-10 w-56 rounded-xl border border-[rgba(242,242,245,0.08)]" />
                      <div className="skeleton-shimmer h-40 w-full rounded-2xl border border-[rgba(242,242,245,0.08)]" />
                    </div>
                  }
                >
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
                      showTimestamps={showTimestamps}
                      onToggleTimestamps={() => setShowTimestamps((prev) => !prev)}
                      topK={topK}
                      onChangeTopK={setTopK}
                      preferredProvider={preferredProvider}
                      onChangePreferredProvider={setPreferredProvider}
                      health={health}
                      stats={stats}
                      conversationCount={conversations.length}
                      onRequestClearAll={() => setClearAllOpen(true)}
                    />
                  )}

                  {activeView === 'about' && (
                    <AboutView onStartChat={() => setActiveView('chat')} />
                  )}
                </Suspense>

                <footer className="mt-10 border-t border-[rgba(242,242,245,0.08)] pt-5 text-center text-[11px] text-[rgba(242,242,245,0.46)]">
                  Engineered &amp; developed by{' '}
                  <a
                    href="https://www.linkedin.com/in/yugalofficial"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[rgba(201,184,255,0.88)] underline-offset-2 transition-colors hover:text-[#F2F2F5] hover:underline"
                  >
                    Yugal (linkedin:yugalofficial)
                  </a>
                </footer>
              </div>
            </div>
          )}
        </main>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete conversation?"
        description={`This removes "${deleteTarget?.title ?? ''}" from this browser's local history.`}
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDeleteConversation}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        isOpen={clearAllOpen}
        title="Clear all conversations?"
        description={`This removes all ${conversations.length} saved conversation${conversations.length === 1 ? '' : 's'} from this browser.`}
        confirmLabel="Clear all"
        destructive
        onConfirm={confirmClearAll}
        onCancel={() => setClearAllOpen(false)}
      />

      {voiceOpen && (
        <Suspense fallback={null}>
          <VoiceOrbModal
            isOpen={voiceOpen}
            onClose={() => setVoiceOpen(false)}
            onSendVoiceQuestion={handleSendVoiceQuestion}
          />
        </Suspense>
      )}

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}

export default App;
