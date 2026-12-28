import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowDown, Menu, RotateCcw, Search } from 'lucide-react';
import { ComposerPill } from './ComposerPill';
import { StreamAnswer } from './StreamAnswer';
import { MediChatGradientMark } from './MediChatBrand';
import type {
  ChatMessage,
  Conversation,
  HealthStatus,
  KnowledgeBaseStats,
} from '../types/medichat';

const SUGGESTION_CARDS = [
  {
    title: 'Hypertension fundamentals',
    prompt: 'Explain the key concepts of hypertension.',
  },
  {
    title: 'Cardiovascular risk factors',
    prompt: 'Summarize cardiovascular risk factors.',
  },
  {
    title: 'Diabetes overview',
    prompt: 'What do the documents say about diabetes?',
  },
];

const GREETING_WORDS = ['What', 'do', 'you', 'want', 'to', 'know?'];

interface ChatWorkspaceProps {
  conversation: Conversation | null;
  isThinking: boolean;
  liveThinkingText: string;
  streamingMessageId: string | null;
  stopSignal: number;
  showTimestamps: boolean;
  stats: KnowledgeBaseStats | null;
  health: HealthStatus | null;
  onSendMessage: (prompt: string) => void;
  onStop: () => void;
  onStreamComplete: (messageId: string, stopped: boolean) => void;
  onInspectPage: (source: string, page: number) => void;
  onSearchCorpusFallback: (query: string) => void;
  onCopyText: (text: string) => void;
  onOpenMobileSidebar: () => void;
  onOpenVoice: () => void;
}

function formatMessageTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function ChatWorkspace({
  conversation,
  isThinking,
  liveThinkingText,
  streamingMessageId,
  stopSignal,
  showTimestamps,
  stats,
  health,
  onSendMessage,
  onStop,
  onStreamComplete,
  onInspectPage,
  onSearchCorpusFallback,
  onCopyText,
  onOpenMobileSidebar,
  onOpenVoice,
}: ChatWorkspaceProps) {
  const [composerValue, setComposerValue] = useState('');
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const logRef = useRef<HTMLDivElement | null>(null);
  const pinnedRef = useRef(true);

  const messages: ChatMessage[] = conversation?.messages ?? [];
  const isBusy = isThinking || streamingMessageId !== null;
  const isFresh = messages.length === 0 && !isThinking;
  const kbUnavailable = health !== null && health.vectorDbStatus !== 'Active';

  const scrollToBottomIfPinned = useCallback(() => {
    const el = logRef.current;
    if (!el || !pinnedRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, []);

  const scrollToBottomSmooth = useCallback(() => {
    const el = logRef.current;
    if (!el) return;
    pinnedRef.current = true;
    setShowScrollBtn(false);
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, []);

  const handleLogScroll = useCallback(() => {
    const el = logRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    pinnedRef.current = distanceFromBottom <= 140;
    setShowScrollBtn(distanceFromBottom > 180);
  }, []);

  useEffect(() => {
    if (!isFresh) {
      pinnedRef.current = true;
      setShowScrollBtn(false);
      scrollToBottomIfPinned();
    }
  }, [conversation?.id, isFresh, messages.length, isThinking, scrollToBottomIfPinned]);

  function handleSend() {
    const trimmed = composerValue.trim();
    if (!trimmed || isBusy || kbUnavailable) return;
    setComposerValue('');
    pinnedRef.current = true;
    onSendMessage(trimmed);
  }

  function handleSuggestionClick(prompt: string) {
    if (isBusy || kbUnavailable) return;
    pinnedRef.current = true;
    onSendMessage(prompt);
  }

  function handleCardPointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mx', `${x}px`);
    e.currentTarget.style.setProperty('--my', `${y}px`);
  }

  function findPreviousUserPrompt(index: number): string | undefined {
    for (let i = index - 1; i >= 0; i--) {
      if (messages[i]?.role === 'user') return messages[i].content;
    }
    return undefined;
  }

  const corpusLead = stats
    ? `MediChat answers from ${stats.totalChunks.toLocaleString()} indexed passages across ${stats.totalPages} medical reference pages, and shows which ones.`
    : 'MediChat answers from indexed medical reference documents, and shows which pages support each reply.';

  return (
    <div className="relative flex h-full w-full min-w-0 flex-col">
      {/* Minimal mobile header bar (<820px) so menu never overlaps messages or greeting */}
      <div className="flex shrink-0 items-center justify-between border-b border-[rgba(242,242,245,0.08)] bg-[rgba(7,5,12,0.58)] px-3 pb-2.5 pt-[calc(10px+env(safe-area-inset-top))] backdrop-blur-[18px] min-[820px]:hidden">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="glass-surface inline-flex h-9 w-9 items-center justify-center rounded-xl text-[rgba(242,242,245,0.88)] hover:text-[#F2F2F5]"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2">
          <MediChatGradientMark className="h-6 w-6 shrink-0" />
          <span className="text-[14px] font-semibold tracking-[-0.02em] text-[#F2F2F5]">
            MediChat
          </span>
        </div>
        <span className="w-9" aria-hidden="true" />
      </div>

      {isFresh ? (
        <section className="main-fresh quiet-scroll min-h-0 flex-1" aria-label="Start a new question">
          {/* Row 1: Kinetic greeting */}
          <div className="flex w-full flex-col items-center justify-end self-end pb-6 pt-4 text-center sm:pb-8 sm:pt-10">
            <h1 className="hero-greeting max-w-[780px] text-balance text-[#F2F2F5]">
              {GREETING_WORDS.map((word, idx) => (
                <span key={`${word}-${idx}`} className="hero-word-clip mr-[0.22em] last:mr-0">
                  <span
                    className="hero-word"
                    style={{ animationDelay: `${idx * 55}ms` }}
                  >
                    {word}
                  </span>
                </span>
              ))}
            </h1>
            <p
              className="blur-settle mt-4 max-w-[540px] text-[15px] leading-relaxed text-[rgba(242,242,245,0.64)] sm:text-[16px]"
              style={{ animationDelay: '220ms' }}
            >
              {corpusLead}
            </p>
            {kbUnavailable && (
              <p className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[rgba(255,111,160,0.35)] bg-[rgba(255,111,160,0.1)] px-4 py-2 text-xs text-[#F2F2F5]">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#FF6FA0]" />
                Knowledge base index is currently unavailable.
              </p>
            )}
          </div>

          {/* Row 2: Centered glass composer pill (view-transition-name: composer) */}
          <div className="mx-auto w-full max-w-[760px]">
            <ComposerPill
              value={composerValue}
              onChange={setComposerValue}
              onSend={handleSend}
              onStop={onStop}
              onOpenVoice={onOpenVoice}
              isBusy={isBusy}
              disabled={kbUnavailable}
              placeholder="Ask anything about your medical documents…"
            />
          </div>

          {/* Row 3: Three pointer-lit suggestion cards */}
          <div
            className="blur-settle mx-auto grid w-full max-w-[760px] grid-cols-1 gap-3 self-start pt-8 sm:grid-cols-3"
            style={{ animationDelay: '340ms' }}
          >
            {SUGGESTION_CARDS.map((card) => (
              <button
                key={card.prompt}
                type="button"
                disabled={isBusy || kbUnavailable}
                onPointerMove={handleCardPointerMove}
                onClick={() => handleSuggestionClick(card.prompt)}
                className="suggestion-card flex flex-col items-start px-4 py-3.5 text-left disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="relative z-10 text-[13px] font-medium text-[#F2F2F5]">
                  {card.title}
                </span>
                <span className="relative z-10 mt-1 text-[12px] leading-snug text-[rgba(242,242,245,0.64)]">
                  {card.prompt}
                </span>
              </button>
            ))}
          </div>

          <footer className="mx-auto mt-6 w-full max-w-[760px] self-end text-center text-[11px] text-[rgba(242,242,245,0.44)]">
            Engineered &amp; developed by{' '}
            <a
              href="https://www.linkedin.com/in/yugalofficial"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[rgba(201,184,255,0.85)] underline-offset-2 transition-colors hover:text-[#F2F2F5] hover:underline"
            >
              Yugal (linkedin:yugalofficial)
            </a>
          </footer>
        </section>
      ) : (
        <section className="main-conversation min-h-0 flex-1" aria-label="Conversation">
          {/* Scrolling message log */}
          <div
            ref={logRef}
            role="log"
            aria-live="off"
            onScroll={handleLogScroll}
            className="quiet-scroll flex-1 overflow-y-auto overflow-x-hidden px-3.5 pb-6 pt-5 sm:px-6 min-[820px]:pt-10"
          >
            <div className="mx-auto w-full max-w-[760px] space-y-6 sm:space-y-7">
              {messages.map((msg, idx) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="msg-enter flex flex-col items-end">
                      <div className="glass-surface max-w-[90%] break-words rounded-[20px] rounded-br-[4px] border-[rgba(201,184,255,0.2)] bg-[rgba(123,92,255,0.16)] px-4 py-3 text-[15px] leading-relaxed text-[#F2F2F5] sm:max-w-[78%]">
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                      {showTimestamps && (
                        <span className="mt-1.5 pr-1 text-[11px] text-[rgba(242,242,245,0.44)] tabular-nums">
                          {formatMessageTime(msg.timestamp)}
                        </span>
                      )}
                    </div>
                  );
                }

                // Hard error state (non-keyless / unexpected failure)
                if (msg.status === 'error') {
                  const retryPrompt = msg.failedQuery ?? findPreviousUserPrompt(idx);
                  return (
                    <div key={msg.id} className="msg-enter space-y-3 text-[15px]">
                      <div className="flex items-start gap-2.5 text-[#F2F2F5]">
                        <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-[#FF6FA0]" />
                        <p className="leading-relaxed text-[rgba(242,242,245,0.88)]">
                          {msg.errorText || msg.content}
                        </p>
                      </div>
                      {retryPrompt && (
                        <div className="flex flex-wrap items-center gap-2 pl-6 text-xs">
                          <button
                            type="button"
                            onClick={() => onSearchCorpusFallback(retryPrompt)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(242,242,245,0.14)] px-3 py-1.5 font-medium text-[#F2F2F5] transition-colors hover:border-[rgba(201,184,255,0.4)] hover:bg-[rgba(42,35,56,0.42)]"
                          >
                            <Search className="h-3.5 w-3.5 text-[#C9B8FF]" />
                            Search matching passages
                          </button>
                          <button
                            type="button"
                            onClick={() => onSendMessage(retryPrompt)}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium text-[rgba(242,242,245,0.68)] transition-colors hover:bg-white/8 hover:text-[#F2F2F5]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Try again
                          </button>
                        </div>
                      )}
                    </div>
                  );
                }

                // Assistant plain text on page (no bubble, no avatar circle)
                const shouldStream = streamingMessageId === msg.id;
                const retryPrompt = msg.failedQuery ?? findPreviousUserPrompt(idx);
                const headerNote =
                  msg.status === 'key_missing'
                    ? 'Passage retrieval mode · Live AI synthesis requires an API key'
                    : msg.provider
                      ? `${msg.provider}${msg.latencyMs !== undefined ? ` · ${msg.latencyMs} ms` : ''}`
                      : undefined;

                return (
                  <div key={msg.id} className="msg-enter">
                    <StreamAnswer
                      text={msg.content}
                      shouldStream={shouldStream}
                      stopSignal={stopSignal}
                      thoughtSteps={msg.thoughtSteps}
                      thoughtDurationMs={msg.thoughtDurationMs}
                      sources={msg.sourceDocuments ?? []}
                      followUps={msg.followUps ?? []}
                      stoppedInitially={msg.stopped}
                      headerNote={headerNote}
                      onStreamProgress={scrollToBottomIfPinned}
                      onStreamComplete={(stopped) => onStreamComplete(msg.id, stopped)}
                      onCopy={onCopyText}
                      onRetry={retryPrompt ? () => onSendMessage(retryPrompt) : undefined}
                      onInspectPage={onInspectPage}
                      onSelectFollowUp={!isBusy && !kbUnavailable ? onSendMessage : undefined}
                    />
                    {showTimestamps && !shouldStream && (
                      <p className="mt-2 text-[11px] text-[rgba(242,242,245,0.44)] tabular-nums">
                        {formatMessageTime(msg.timestamp)}
                      </p>
                    )}
                  </div>
                );
              })}

              {/* Live thinking state: single pulsing dot + shimmering text */}
              {isThinking && (
                <div className="msg-enter flex items-center gap-3 py-1" role="status" aria-live="polite">
                  <span className="thinking-dot shrink-0" aria-hidden="true" />
                  <span className="thinking-shimmer text-[15px] font-medium">
                    {liveThinkingText}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Pinned bottom composer dock with floating scroll-to-bottom button */}
          <div className="relative shrink-0 px-3 pb-[calc(12px+env(safe-area-inset-bottom))] pt-2 sm:px-4 sm:pb-4">
            {showScrollBtn && (
              <button
                type="button"
                onClick={scrollToBottomSmooth}
                aria-label="Scroll to latest message"
                className="scroll-bottom-btn glass-surface absolute -top-11 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-[#F2F2F5] shadow-lg"
              >
                <ArrowDown className="h-3.5 w-3.5 text-[#C9B8FF]" />
                Latest
              </button>
            )}
            <div className="mx-auto w-full max-w-[760px]">
              <ComposerPill
                value={composerValue}
                onChange={setComposerValue}
                onSend={handleSend}
                onStop={onStop}
                onOpenVoice={onOpenVoice}
                isBusy={isBusy}
                disabled={kbUnavailable}
                placeholder="Ask a follow-up question…"
              />
              <p className="mt-2.5 text-center text-[11px] leading-relaxed text-[rgba(242,242,245,0.44)]">
                MediChat answers strictly from indexed medical documents — not clinical advice.
                <span className="mx-1.5 hidden sm:inline">·</span>
                <span className="block sm:inline">
                  Engineered &amp; developed by{' '}
                  <a
                    href="https://www.linkedin.com/in/yugalofficial"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[rgba(201,184,255,0.85)] underline-offset-2 transition-colors hover:text-[#F2F2F5] hover:underline"
                  >
                    Yugal (linkedin:yugalofficial)
                  </a>
                </span>
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
