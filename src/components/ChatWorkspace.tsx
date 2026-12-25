import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Activity,
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  FileSearch,
  FolderOpen,
  Heart,
  Lightbulb,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Stethoscope,
  Zap,
} from 'lucide-react';
import {
  KnowledgeBooksIllustration,
  MediChatLogoMark,
  WelcomeMedicalIllustration,
} from './MediChatBrand';
import { SourceCitations, SourceDetailsInspector } from './CitationsPanel';
import { StatsStrip } from './StatsStrip';
import type {
  ActiveView,
  ChatMessage,
  Conversation,
  HealthStatus,
  KnowledgeBaseStats,
  SourcePassage,
} from '../types/medichat';

const SUGGESTED_PROMPTS = [
  {
    text: 'Explain the key concepts of hypertension.',
    icon: Heart,
    color: 'text-[#0F9D92] dark:text-teal-300',
  },
  {
    text: 'Summarize cardiovascular risk factors.',
    icon: Activity,
    color: 'text-[#2563EB] dark:text-blue-300',
  },
  {
    text: 'What do the available documents say about diabetes?',
    icon: FileSearch,
    color: 'text-[#0F9D92] dark:text-teal-300',
  },
  {
    text: 'Find references related to diagnostic procedures.',
    icon: Stethoscope,
    color: 'text-[#2563EB] dark:text-sky-300',
  },
];

interface ChatWorkspaceProps {
  conversation: Conversation | null;
  isLoading: boolean;
  loadingStage: 'retrieving' | 'generating';
  topK: number;
  showTimestamps: boolean;
  stats: KnowledgeBaseStats | null;
  statsLoading: boolean;
  health: HealthStatus | null;
  onSendMessage: (prompt: string) => void;
  onNewConversation: () => void;
  onNavigateView: (view: ActiveView) => void;
  onRefreshKb: () => void;
  onInspectPage: (source: string, page: number) => void;
  onSearchCorpusFallback: (query: string) => void;
  onCopyText: (text: string) => void;
}

function formatMessageTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function ChatWorkspace({
  conversation,
  isLoading,
  loadingStage,
  topK,
  showTimestamps,
  stats,
  statsLoading,
  health,
  onSendMessage,
  onNewConversation,
  onNavigateView,
  onRefreshKb,
  onInspectPage,
  onSearchCorpusFallback,
  onCopyText,
}: ChatWorkspaceProps) {
  const [composerValue, setComposerValue] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [inspectedPassages, setInspectedPassages] = useState<SourcePassage[] | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const messages: ChatMessage[] = conversation?.messages ?? [];

  useEffect(() => {
    setInspectedPassages(null);
  }, [conversation?.id]);

  useEffect(() => {
    if (messages.length > 0 || isLoading) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, isLoading]);

  function autoResize() {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }

  function submitCurrent() {
    const trimmed = composerValue.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setComposerValue('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitCurrent();
    }
  }

  function handleCopy(id: string, content: string) {
    onCopyText(content);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
  }

  const kbUnavailable = health !== null && health.vectorDbStatus !== 'Active';

  return (
    <div className="space-y-4">
      {/* Real-Data KPI Row */}
      <StatsStrip stats={stats} loading={statsLoading} />

      {/* Two-Column Main Chat + Right Context Panel */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Main Conversational Card */}
        <section
          aria-label="Conversation workspace"
          className="flex min-h-[600px] flex-col overflow-hidden rounded-2xl border border-[#E5EAF0] bg-white shadow-[0_1px_3px_rgba(16,42,67,0.04)] xl:col-span-9 dark:border-[#1E344A] dark:bg-[#112132]"
        >
          {/* Welcome Hero Banner */}
          <div className="welcome-gradient relative flex items-center justify-between gap-4 border-b border-[#DCECE9] px-5 py-5 sm:px-7 dark:border-[#1E344A]">
            <div className="relative z-10 max-w-xl">
              <h1 className="text-balance font-display text-xl font-bold tracking-tight text-[#102A43] sm:text-2xl dark:text-slate-50">
                Your Medical Knowledge, Within Reach.
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                Ask questions about your medical documents and get clear, context-grounded answers
                with transparent source references.
              </p>
            </div>
            <div className="hidden h-24 w-56 shrink-0 md:block">
              <WelcomeMedicalIllustration />
            </div>
          </div>

          {/* Suggested Prompts Band (Always accessible when chat is empty, compact prompt bar otherwise) */}
          {messages.length === 0 && (
            <div className="border-b border-[#E5EAF0] bg-[#F1FAF9] px-5 py-4 sm:px-7 dark:border-[#1E344A] dark:bg-[#0D212B]">
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-[#102A43] dark:text-teal-100">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                <span>Try asking:</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {SUGGESTED_PROMPTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.text}
                      type="button"
                      disabled={isLoading || kbUnavailable}
                      onClick={() => onSendMessage(item.text)}
                      className="flex items-start gap-2.5 rounded-xl border border-[#D4E7E4] bg-white px-3.5 py-3 text-left text-xs font-medium leading-snug text-[#172B4D] shadow-[0_1px_2px_rgba(16,42,67,0.02)] transition-all hover:-translate-y-0.5 hover:border-[#0F9D92] hover:bg-[#F7FCFB] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#21424E] dark:bg-[#112636] dark:text-slate-100 dark:hover:border-teal-400 dark:hover:bg-[#153145]"
                    >
                      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${item.color}`} />
                      <span>{item.text}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Knowledge Base Unavailable Banner */}
          {kbUnavailable && (
            <div
              role="alert"
              className="mx-5 mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626] dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">Knowledge base unavailable</p>
                <p className="mt-0.5 text-xs">
                  The indexed medical knowledge store could not be loaded. Check server logs or
                  verify data/knowledge_base.json.
                </p>
              </div>
            </div>
          )}

          {/* Messages Scroll Area */}
          <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-7">
            {messages.length === 0 && !isLoading && (
              <div className="flex h-full min-h-[200px] flex-col items-center justify-center py-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E7F5F2] text-[#0F9D92] dark:bg-teal-950/60 dark:text-teal-300">
                  <BookOpen className="h-6 w-6" />
                </div>
                <p className="mt-3 font-display text-sm font-semibold text-[#102A43] dark:text-slate-100">
                  Grounded strictly in your indexed medical references
                </p>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                  {stats
                    ? `${stats.totalChunks.toLocaleString()} searchable chunks across ${stats.totalPages} pages are loaded and ready. Responses always cite verifiable source pages.`
                    : 'Loading indexed medical documents...'}
                </p>
                {health && !health.llmConfigured && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#D97706]" />
                    <span>
                      LLM API key not detected. Configure{' '}
                      <code className="font-mono font-semibold">GROQ_API_KEY</code> or{' '}
                      <code className="font-mono font-semibold">GEMINI_API_KEY</code> in Settings
                      &gt; Secrets, or browse passages directly.
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateView('kb')}
                      className="font-semibold underline underline-offset-2 hover:text-amber-950 dark:hover:text-white"
                    >
                      Open Corpus Search
                    </button>
                  </div>
                )}
              </div>
            )}

            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex items-start justify-end gap-3">
                    <div className="max-w-[85%] sm:max-w-[75%]">
                      <div className="rounded-2xl rounded-tr-sm border border-[#CBE6E1] bg-[#E7F5F2] px-4 py-3 text-sm leading-relaxed text-[#102A43] dark:border-teal-800/70 dark:bg-[#133840] dark:text-slate-50">
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                      {showTimestamps && (
                        <div className="mt-1 flex items-center justify-end gap-1.5 pr-1 text-[11px] text-[#64748B] tabular-nums dark:text-slate-400">
                          <span>{formatMessageTime(msg.timestamp)}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#102A43] text-xs font-bold text-white dark:bg-[#0F9D92]">
                      Y
                    </div>
                  </div>
                );
              }

              // Assistant Missing-Key State (honest notice + real retrieved passages)
              if (msg.status === 'key_missing') {
                return (
                  <div key={msg.id} className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E7F5F2] shadow-sm dark:bg-teal-950/60">
                      <MediChatLogoMark className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 max-w-[92%] flex-1 sm:max-w-[88%]">
                      <div className="rounded-2xl rounded-tl-sm border border-amber-200 bg-amber-50/75 p-4 sm:p-5 dark:border-amber-900/60 dark:bg-amber-950/25">
                        <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
                          <AlertCircle className="h-4 w-4 shrink-0 text-[#D97706] dark:text-amber-400" />
                          <span>AI synthesis unavailable — API key required</span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-amber-900/90 dark:text-amber-100/90">
                          Add <code className="font-mono font-semibold">GEMINI_API_KEY</code> or{' '}
                          <code className="font-mono font-semibold">GROQ_API_KEY</code> in{' '}
                          <strong>Settings &gt; Secrets</strong> to generate summarized answers.
                          {msg.sourceDocuments && msg.sourceDocuments.length > 0
                            ? ' Below are the matching medical source passages retrieved directly from your indexed corpus:'
                            : ''}
                        </p>

                        {msg.sourceDocuments && msg.sourceDocuments.length > 0 && (
                          <SourceCitations
                            passages={msg.sourceDocuments}
                            onViewDetails={() => setInspectedPassages(msg.sourceDocuments!)}
                            onInspectPage={onInspectPage}
                          />
                        )}

                        {msg.failedQuery && (
                          <div className="mt-3.5 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSearchCorpusFallback(msg.failedQuery!)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F9D92] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F9D92] transition-colors hover:bg-[#E7F5F2] dark:bg-[#112132] dark:text-teal-300"
                            >
                              <Search className="h-3.5 w-3.5" />
                              Explore in Corpus Search
                            </button>
                            <button
                              type="button"
                              onClick={() => onSendMessage(msg.failedQuery!)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-50 dark:border-amber-800 dark:bg-[#112132] dark:text-amber-200"
                            >
                              <RefreshCw className="h-3 w-3" />
                              Retry
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              // Assistant Error State
              if (msg.status === 'error') {
                return (
                  <div key={msg.id} className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E7F5F2] dark:bg-teal-950/60">
                      <MediChatLogoMark className="h-6 w-6" />
                    </div>
                    <div className="max-w-[90%] flex-1 rounded-2xl border border-red-200 bg-red-50/80 p-4 dark:border-red-900/60 dark:bg-red-950/30">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#DC2626] dark:text-red-300">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>Unable to generate answer</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-red-800 dark:text-red-200">
                        {msg.errorText || msg.content}
                      </p>
                      {msg.failedQuery && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSearchCorpusFallback(msg.failedQuery!)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F9D92] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F9D92] transition-colors hover:bg-[#E7F5F2] dark:bg-[#112132] dark:text-teal-300 dark:hover:bg-teal-950/60"
                          >
                            <Search className="h-3.5 w-3.5" />
                            Search matching passages directly
                          </button>
                          <button
                            type="button"
                            onClick={() => onSendMessage(msg.failedQuery!)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-800 dark:bg-[#112132] dark:text-red-300"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Retry
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              // Assistant Normal or No-Context State
              const isNoContext = msg.status === 'no_context';
              return (
                <div key={msg.id} className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E7F5F2] shadow-sm dark:bg-teal-950/60">
                    <MediChatLogoMark className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 max-w-[92%] flex-1 sm:max-w-[88%]">
                    <div
                      className={`rounded-2xl rounded-tl-sm border p-4 sm:p-5 ${
                        isNoContext
                          ? 'border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20'
                          : 'border-[#E5EAF0] bg-white shadow-[0_1px_2px_rgba(16,42,67,0.03)] dark:border-[#1E344A] dark:bg-[#0E1D2D]'
                      }`}
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-xs font-bold text-[#102A43] dark:text-white">
                            MediChat
                          </span>
                          {msg.provider && (
                            <span className="font-mono text-[10px] text-[#64748B] tabular-nums dark:text-slate-400">
                              {msg.provider}
                              {msg.latencyMs !== undefined ? ` · ${msg.latencyMs} ms` : ''}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          aria-label="Copy response"
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#64748B] transition-colors hover:bg-slate-100 hover:text-[#102A43] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-[#16A34A]" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>

                      <div className="markdown-prose text-sm leading-relaxed text-[#172B4D] dark:text-slate-200">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>

                      {msg.sourceDocuments && msg.sourceDocuments.length > 0 && (
                        <SourceCitations
                          passages={msg.sourceDocuments}
                          onViewDetails={() => setInspectedPassages(msg.sourceDocuments!)}
                          onInspectPage={onInspectPage}
                        />
                      )}
                    </div>

                    {showTimestamps && (
                      <p className="mt-1 pl-1 text-[11px] text-[#64748B] tabular-nums dark:text-slate-400">
                        {formatMessageTime(msg.timestamp)}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Loading Indicator */}
            {isLoading && (
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E7F5F2] dark:bg-teal-950/60">
                  <MediChatLogoMark className="h-6 w-6" />
                </div>
                <div className="rounded-2xl rounded-tl-sm border border-[#E5EAF0] bg-[#F8FAFC] px-4 py-3.5 dark:border-[#1E344A] dark:bg-[#0E1D2D]">
                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center gap-1" aria-hidden="true">
                      <span className="typing-dot h-2 w-2 rounded-full bg-[#0F9D92]" />
                      <span className="typing-dot h-2 w-2 rounded-full bg-[#0F9D92]" />
                      <span className="typing-dot h-2 w-2 rounded-full bg-[#0F9D92]" />
                    </div>
                    <span className="text-xs font-medium text-[#64748B] dark:text-slate-300">
                      {loadingStage === 'retrieving'
                        ? `Retrieving top-${topK} relevant medical passages...`
                        : 'Synthesizing citation-grounded response...'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Chat Input Composer */}
          <div className="border-t border-[#E5EAF0] bg-white px-4 pb-3.5 pt-3 sm:px-6 dark:border-[#1E344A] dark:bg-[#112132]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitCurrent();
              }}
              className="flex items-end gap-2 rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] p-2 transition-colors focus-within:border-[#0F9D92] focus-within:bg-white dark:border-[#243E57] dark:bg-[#0D1A28] dark:focus-within:border-teal-400"
            >
              <textarea
                ref={textareaRef}
                rows={1}
                value={composerValue}
                onChange={(e) => {
                  setComposerValue(e.target.value);
                  autoResize();
                }}
                onKeyDown={handleKeyDown}
                disabled={isLoading || kbUnavailable}
                placeholder="Ask a question about your medical documents..."
                aria-label="Ask a question about your medical documents"
                className="max-h-[150px] min-h-[40px] flex-1 resize-none bg-transparent px-2.5 py-2 text-sm text-[#102A43] placeholder:text-[#94A3B8] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={isLoading || kbUnavailable || !composerValue.trim()}
                aria-label="Send message"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F9D92] text-white transition-colors hover:bg-[#0C8077] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-[11px] text-[#64748B] dark:text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0F9D92] dark:text-teal-400" />
              <span>
                MediChat provides information from available documents and is not a substitute for
                professional medical advice.
              </span>
            </p>
          </div>
        </section>

        {/* Right Contextual Panel */}
        <aside className="space-y-4 xl:col-span-3" aria-label="Knowledge base context panel">
          {inspectedPassages ? (
            <SourceDetailsInspector
              passages={inspectedPassages}
              onBack={() => setInspectedPassages(null)}
              onInspectPage={onInspectPage}
            />
          ) : (
            <>
              {/* Medical Knowledge Base Summary Card */}
              <div className="rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-[0_1px_2px_rgba(16,42,67,0.03)] dark:border-[#1E344A] dark:bg-[#112132]">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#102A43] dark:text-slate-100">
                      Medical Knowledge Base
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                      Explore the documents powering your AI assistant.
                    </p>
                  </div>
                </div>

                <div className="my-4">
                  <KnowledgeBooksIllustration />
                </div>

                <ul className="space-y-2 text-xs font-medium text-[#172B4D] dark:text-slate-200">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A] dark:text-emerald-400" />
                    <span className="tabular-nums">
                      {stats ? `${stats.totalDocuments} Medical PDF Document${stats.totalDocuments === 1 ? '' : 's'}` : 'Loading documents...'}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A] dark:text-emerald-400" />
                    <span className="tabular-nums">
                      {stats ? `${stats.totalChunks.toLocaleString()} Knowledge Chunks` : 'Loading chunks...'}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A] dark:text-emerald-400" />
                    <span>{stats?.retrieverEngine ?? 'FAISS Vector Database'}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        health?.vectorDbStatus === 'Active'
                          ? 'text-[#16A34A] dark:text-emerald-400'
                          : 'text-[#D97706]'
                      }`}
                    />
                    <span>
                      {health?.vectorDbStatus === 'Active' ? 'Ready for Search' : 'Index Unavailable'}
                    </span>
                  </li>
                </ul>
              </div>

              {/* Quick Actions Card */}
              <div className="rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-[0_1px_2px_rgba(16,42,67,0.03)] dark:border-[#1E344A] dark:bg-[#112132]">
                <div className="mb-3 flex items-center gap-2">
                  <Zap className="h-4 w-4 text-amber-500" />
                  <h2 className="font-display text-sm font-bold text-[#102A43] dark:text-slate-100">
                    Quick Actions
                  </h2>
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={onNewConversation}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] px-3.5 py-2.5 text-left text-xs font-semibold text-[#102A43] transition-colors hover:border-[#0F9D92]/60 hover:bg-[#E7F5F2] dark:border-[#1E344A] dark:bg-[#0D1A28] dark:text-slate-100 dark:hover:border-teal-500/60 dark:hover:bg-teal-950/40"
                  >
                    <PlusCircle className="h-4 w-4 text-[#0F9D92] dark:text-teal-300" />
                    New Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateView('documents')}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] px-3.5 py-2.5 text-left text-xs font-semibold text-[#102A43] transition-colors hover:border-[#0F9D92]/60 hover:bg-[#E7F5F2] dark:border-[#1E344A] dark:bg-[#0D1A28] dark:text-slate-100 dark:hover:border-teal-500/60 dark:hover:bg-teal-950/40"
                  >
                    <FolderOpen className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />
                    View Documents
                  </button>
                  <button
                    type="button"
                    onClick={onRefreshKb}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] px-3.5 py-2.5 text-left text-xs font-semibold text-[#102A43] transition-colors hover:border-[#0F9D92]/60 hover:bg-[#E7F5F2] dark:border-[#1E344A] dark:bg-[#0D1A28] dark:text-slate-100 dark:hover:border-teal-500/60 dark:hover:bg-teal-950/40"
                  >
                    <RefreshCw className="h-4 w-4 text-[#0F9D92] dark:text-teal-300" />
                    Refresh Index Status
                  </button>
                </div>
              </div>

              {/* AI Safety Notice Card */}
              <div className="rounded-2xl border border-[#D4E7E4] bg-[#F2FAF8] p-5 dark:border-teal-900/50 dark:bg-teal-950/25">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#0F9D92] dark:text-teal-300" />
                  <h2 className="font-display text-sm font-bold text-[#102A43] dark:text-teal-100">
                    AI Safety Notice
                  </h2>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
                  MediChat is an informational assistant that answers using available medical
                  documents. It does not diagnose conditions or replace consultation with a
                  qualified healthcare professional.
                </p>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
