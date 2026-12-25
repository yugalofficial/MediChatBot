import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  RefreshCw,
  Search,
  Server,
} from 'lucide-react';
import { StatsStrip } from './StatsStrip';
import type { CorpusSearchHit, HealthStatus, KnowledgeBaseStats } from '../types/medichat';

interface KnowledgeBaseViewProps {
  stats: KnowledgeBaseStats | null;
  statsLoading: boolean;
  health: HealthStatus | null;
  topK: number;
  onChangeTopK: (k: number) => void;
  onRefresh: () => void;
  onInspectPage: (source: string, page: number) => void;
  initialSearchQuery?: string;
}

export function KnowledgeBaseView({
  stats,
  statsLoading,
  health,
  topK,
  onChangeTopK,
  onRefresh,
  onInspectPage,
  initialSearchQuery = '',
}: KnowledgeBaseViewProps) {
  const [query, setQuery] = useState(initialSearchQuery);
  const [hits, setHits] = useState<CorpusSearchHit[]>([]);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  async function runSearch(qText: string, kVal: number) {
    const trimmed = qText.trim();
    if (!trimmed) return;
    setSearching(true);
    setHasSearched(true);
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(trimmed)}&k=${Math.max(1, Math.min(10, kVal))}`
      );
      const data = (await res.json()) as { passages?: CorpusSearchHit[]; latencyMs?: number };
      setHits(data.passages ?? []);
      setLatencyMs(typeof data.latencyMs === 'number' ? data.latencyMs : null);
    } catch {
      setHits([]);
      setLatencyMs(null);
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    if (initialSearchQuery.trim()) {
      setQuery(initialSearchQuery);
      void runSearch(initialSearchQuery, topK);
    }
  }, [initialSearchQuery]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runSearch(query, topK);
  }

  const healthChecks = [
    {
      label: 'Indexed Vector Store',
      detail:
        health?.vectorDbStatus === 'Active'
          ? `${health.chunksLoaded.toLocaleString()} chunks loaded in memory`
          : 'Vector store unavailable',
      ok: health?.vectorDbStatus === 'Active',
      icon: Database,
    },
    {
      label: 'Embedding Metadata',
      detail: `${stats?.embeddingModel ?? 'all-MiniLM-L6-v2'} · Chunk ${stats?.chunkSizeConfig ?? 500} / Overlap ${stats?.chunkOverlapConfig ?? 50}`,
      ok: Boolean(stats && stats.totalChunks > 0),
      icon: Cpu,
    },
    {
      label: 'Retrieval Readiness',
      detail: `Top-${topK} BM25 lexical ranking active`,
      ok: health?.vectorDbStatus === 'Active',
      icon: Search,
    },
    {
      label: 'LLM Provider Connectivity',
      detail: health?.llmConfigured
        ? `${health.activeProvider} (${health.activeModel}) key detected`
        : 'No GROQ_API_KEY or GEMINI_API_KEY configured',
      ok: Boolean(health?.llmConfigured),
      icon: Server,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#102A43] dark:text-slate-50">
            Medical Knowledge Base
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Explore the documents and indexed passages powering your AI-assisted medical knowledge
            experience.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-[#E5EAF0] bg-white px-4 py-2 text-xs font-semibold text-[#102A43] transition-colors hover:border-[#0F9D92] hover:bg-[#E7F5F2] dark:border-[#1E344A] dark:bg-[#112132] dark:text-slate-100 dark:hover:bg-teal-950/40"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Status
        </button>
      </div>

      <StatsStrip stats={stats} loading={statsLoading} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Direct Corpus Search */}
        <section className="rounded-2xl border border-[#E5EAF0] bg-white p-5 lg:col-span-8 dark:border-[#1E344A] dark:bg-[#112132]">
          <div className="flex flex-col gap-3 border-b border-[#E5EAF0] pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#1E344A]">
            <div>
              <h2 className="font-display text-base font-bold text-[#102A43] dark:text-slate-100">
                Direct Corpus Passage Search
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                Query raw medical reference chunks directly with page numbers and BM25 scores.
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-[#E5EAF0] bg-[#F6F9FC] p-1 dark:border-[#1E344A] dark:bg-[#0D1A28]">
              <span className="px-2 font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                Top-K
              </span>
              {[2, 3, 5, 8].map((kVal) => (
                <button
                  key={kVal}
                  type="button"
                  onClick={() => onChangeTopK(kVal)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors ${
                    topK === kVal
                      ? 'bg-[#0F9D92] text-white'
                      : 'text-[#64748B] hover:bg-white hover:text-[#102A43] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                >
                  {kVal}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search clinical terms (e.g., hypertension, insulin, asthma, angina)..."
                aria-label="Search medical knowledge chunks"
                className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] py-2.5 pl-10 pr-4 text-sm text-[#102A43] placeholder:text-[#94A3B8] focus:border-[#0F9D92] focus:bg-white focus:outline-none dark:border-[#243E57] dark:bg-[#0D1A28] dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={searching || !query.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F9D92] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0C8077] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <Search className="h-4 w-4" />
              Search Corpus
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {['hypertension', 'diabetes mellitus', 'cardiovascular', 'diagnostic'].map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => {
                  setQuery(term);
                  void runSearch(term, topK);
                }}
                className="rounded-lg border border-[#E5EAF0] bg-[#F6F9FC] px-2.5 py-1 text-xs font-medium text-[#475569] transition-colors hover:border-[#0F9D92] hover:bg-[#E7F5F2] hover:text-[#102A43] dark:border-[#1E344A] dark:bg-[#0D1A28] dark:text-slate-300 dark:hover:border-teal-400"
              >
                {term}
              </button>
            ))}
            {latencyMs !== null && (
              <span className="ml-auto font-mono text-[11px] text-[#64748B] tabular-nums dark:text-slate-400">
                {hits.length} results in {latencyMs} ms
              </span>
            )}
          </div>

          <div className="mt-5 space-y-3">
            {searching ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-24 animate-pulse rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] dark:border-[#1E344A] dark:bg-[#0D1A28]"
                  />
                ))}
              </div>
            ) : !hasSearched ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-6 py-10 text-center dark:border-[#243E57] dark:bg-[#0D1A28]">
                <Search className="mx-auto h-7 w-7 text-[#94A3B8]" />
                <p className="mt-2.5 text-sm font-semibold text-[#102A43] dark:text-slate-100">
                  Search real indexed chunks
                </p>
                <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                  Works immediately against the extracted medical corpus, even without an LLM API
                  key configured.
                </p>
              </div>
            ) : hits.length === 0 ? (
              <p className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] px-4 py-8 text-center text-sm text-[#64748B] dark:border-[#1E344A] dark:bg-[#0D1A28] dark:text-slate-400">
                No matching medical passages found for “{query}”.
              </p>
            ) : (
              hits.map((hit, idx) => (
                <article
                  key={`${hit.id}-${idx}`}
                  className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-4 dark:border-[#1E344A] dark:bg-[#0D1A28]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EAF0] pb-2 dark:border-[#1E344A]">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#0F9D92] dark:text-teal-300">
                        [{String(idx + 1).padStart(2, '0')}]
                      </span>
                      <span className="truncate text-xs font-semibold text-[#102A43] dark:text-slate-100">
                        {hit.source}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                      <span className="text-[#2563EB] dark:text-sky-300">
                        {typeof hit.page === 'number' ? `Page ${hit.page + 1}` : 'Page N/A'}
                      </span>
                      <span className="text-[#64748B] dark:text-slate-400">
                        Score {hit.score.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2.5 whitespace-pre-line text-xs leading-relaxed text-[#172B4D] dark:text-slate-200">
                    {hit.text}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-[#64748B] tabular-nums dark:text-slate-400">
                      Chunk #{hit.id}
                    </span>
                    {typeof hit.page === 'number' && (
                      <button
                        type="button"
                        onClick={() => onInspectPage(hit.source, hit.page! + 1)}
                        className="inline-flex items-center gap-1 font-semibold text-[#0F9D92] hover:underline dark:text-teal-300"
                      >
                        Browse Page {hit.page + 1}
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        {/* System Health & Pipeline Specs */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-[#E5EAF0] bg-white p-5 dark:border-[#1E344A] dark:bg-[#112132]">
            <h2 className="font-display text-base font-bold text-[#102A43] dark:text-slate-100">
              System Readiness
            </h2>
            <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
              Live checks against the backend server.
            </p>

            <div className="mt-4 space-y-3">
              {healthChecks.map((check) => {
                const Icon = check.icon;
                return (
                  <div
                    key={check.label}
                    className="flex items-start gap-3 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-3 dark:border-[#1E344A] dark:bg-[#0D1A28]"
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B] dark:text-slate-400" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#102A43] dark:text-slate-100">
                          {check.label}
                        </p>
                        {check.ok ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A] dark:text-emerald-400" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706] dark:text-amber-400" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#64748B] dark:text-slate-400">
                        {check.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5EAF0] bg-white p-5 dark:border-[#1E344A] dark:bg-[#112132]">
            <h2 className="font-display text-sm font-bold text-[#102A43] dark:text-slate-100">
              Original Index Parameters
            </h2>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-[#E5EAF0] pb-2 dark:border-[#1E344A]">
                <dt className="text-[#64748B] dark:text-slate-400">Chunk Size</dt>
                <dd className="font-mono font-semibold text-[#102A43] tabular-nums dark:text-slate-100">
                  {stats?.chunkSizeConfig ?? 500} chars
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-[#E5EAF0] pb-2 dark:border-[#1E344A]">
                <dt className="text-[#64748B] dark:text-slate-400">Chunk Overlap</dt>
                <dd className="font-mono font-semibold text-[#102A43] tabular-nums dark:text-slate-100">
                  {stats?.chunkOverlapConfig ?? 50} chars
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-[#E5EAF0] pb-2 dark:border-[#1E344A]">
                <dt className="text-[#64748B] dark:text-slate-400">Total Pages</dt>
                <dd className="font-mono font-semibold text-[#102A43] tabular-nums dark:text-slate-100">
                  {stats?.totalPages ?? 0}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#64748B] dark:text-slate-400">Index Payload</dt>
                <dd className="font-mono font-semibold text-[#102A43] tabular-nums dark:text-slate-100">
                  {stats ? `${(stats.indexSizeBytes / (1024 * 1024)).toFixed(2)} MB` : '—'}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
