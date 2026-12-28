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
import { searchCorpus } from '../services/api';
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
      const data = await searchCorpus(trimmed, kVal);
      setHits(data.passages);
      setLatencyMs(data.latencyMs);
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
      label: 'Indexed vector store',
      detail:
        health?.vectorDbStatus === 'Active'
          ? `${health.chunksLoaded.toLocaleString()} chunks loaded in memory`
          : 'Vector store unavailable',
      ok: health?.vectorDbStatus === 'Active',
      icon: Database,
    },
    {
      label: 'Embedding metadata',
      detail: `${stats?.embeddingModel ?? 'all-MiniLM-L6-v2'} · Chunk ${stats?.chunkSizeConfig ?? 500} / Overlap ${stats?.chunkOverlapConfig ?? 50}`,
      ok: Boolean(stats && stats.totalChunks > 0),
      icon: Cpu,
    },
    {
      label: 'Retrieval readiness',
      detail: `Top-${topK} BM25 lexical ranking active`,
      ok: health?.vectorDbStatus === 'Active',
      icon: Search,
    },
    {
      label: 'LLM provider connectivity',
      detail: health?.llmConfigured
        ? `${health.activeProvider} (${health.activeModel}) key detected`
        : 'No GEMINI_API_KEY, GROQ_API_KEY, or XAI_API_KEY configured',
      ok: Boolean(
        health?.llmConfigured ||
          health?.providers.geminiConfigured ||
          health?.providers.groqConfigured ||
          health?.providers.grokConfigured
      ),
      icon: Server,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.04em] text-[#F2F2F5]">
            Knowledge Base
          </h1>
          <p className="mt-1 text-sm text-[rgba(242,242,245,0.64)]">
            Search raw indexed passages and inspect retrieval health directly.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="glass-surface inline-flex items-center gap-2 self-start rounded-xl px-4 py-2 text-xs font-medium text-[#F2F2F5] transition-colors hover:border-[rgba(201,184,255,0.38)]"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#C9B8FF]" />
          Refresh status
        </button>
      </div>

      <StatsStrip stats={stats} loading={statsLoading} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Direct Corpus Search */}
        <section className="glass-surface rounded-2xl p-5 lg:col-span-8">
          <div className="flex flex-col gap-3 border-b border-[rgba(242,242,245,0.1)] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-[15px] font-semibold text-[#F2F2F5]">
                Direct corpus passage search
              </h2>
              <p className="mt-0.5 text-xs text-[rgba(242,242,245,0.56)]">
                Query indexed medical chunks with page numbers and BM25 scores.
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-[rgba(242,242,245,0.12)] bg-[rgba(7,5,12,0.5)] p-1">
              <span className="px-2 font-mono text-[11px] text-[rgba(242,242,245,0.52)]">
                Top-K
              </span>
              {[2, 3, 5, 8].map((kVal) => (
                <button
                  key={kVal}
                  type="button"
                  onClick={() => onChangeTopK(kVal)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-xs font-medium tabular-nums transition-colors ${
                    topK === kVal
                      ? 'bg-[rgba(201,184,255,0.2)] text-[#F2F2F5]'
                      : 'text-[rgba(242,242,245,0.56)] hover:text-[#F2F2F5]'
                  }`}
                >
                  {kVal}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[rgba(242,242,245,0.42)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search clinical terms (hypertension, insulin, asthma, angina)…"
                aria-label="Search medical knowledge chunks"
                className="w-full rounded-xl border border-[rgba(242,242,245,0.12)] bg-[rgba(7,5,12,0.55)] py-2.5 pl-10 pr-4 text-sm text-[#F2F2F5] placeholder:text-[rgba(242,242,245,0.4)] focus:border-[rgba(201,184,255,0.4)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={searching || !query.trim()}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#F2F2F5] px-5 py-2.5 text-sm font-medium text-[#07050C] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Search className="h-4 w-4" />
              Search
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
                className="rounded-lg border border-[rgba(242,242,245,0.12)] px-2.5 py-1 text-xs text-[rgba(242,242,245,0.7)] transition-colors hover:border-[rgba(201,184,255,0.35)] hover:text-[#F2F2F5]"
              >
                {term}
              </button>
            ))}
            {latencyMs !== null && (
              <span className="ml-auto font-mono text-[11px] text-[rgba(242,242,245,0.52)] tabular-nums">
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
                    className="skeleton-shimmer h-24 rounded-xl border border-[rgba(242,242,245,0.1)]"
                  />
                ))}
              </div>
            ) : !hasSearched ? (
              <div className="rounded-xl border border-dashed border-[rgba(242,242,245,0.14)] bg-[rgba(7,5,12,0.32)] px-6 py-10 text-center">
                <Search className="mx-auto h-6 w-6 text-[rgba(242,242,245,0.4)]" />
                <p className="mt-2.5 text-sm font-medium text-[#F2F2F5]">
                  Search real indexed chunks
                </p>
                <p className="mt-1 text-xs text-[rgba(242,242,245,0.56)]">
                  Works immediately against the extracted corpus, even without an LLM API key.
                </p>
              </div>
            ) : hits.length === 0 ? (
              <p className="rounded-xl border border-[rgba(242,242,245,0.1)] bg-[rgba(7,5,12,0.35)] px-4 py-8 text-center text-sm text-[rgba(242,242,245,0.56)]">
                No matching passages found for “{query}”.
              </p>
            ) : (
              hits.map((hit, idx) => (
                <article
                  key={`${hit.id}-${idx}`}
                  style={{ animationDelay: `${Math.min(idx * 45, 270)}ms` }}
                  className="stagger-item rounded-xl border border-[rgba(242,242,245,0.1)] bg-[rgba(7,5,12,0.45)] p-4 transition-colors hover:border-[rgba(201,184,255,0.28)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(242,242,245,0.08)] pb-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#C9B8FF]">
                        [{String(idx + 1).padStart(2, '0')}]
                      </span>
                      <span className="truncate text-xs font-medium text-[#F2F2F5]">
                        {hit.source}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
                      <span className="text-[#C9B8FF]">
                        {typeof hit.page === 'number' ? `Page ${hit.page + 1}` : 'Page N/A'}
                      </span>
                      <span className="text-[rgba(242,242,245,0.5)]">
                        Score {hit.score.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2.5 whitespace-pre-line text-[13px] leading-relaxed text-[rgba(242,242,245,0.82)]">
                    {hit.text}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-[11px]">
                    <span className="font-mono text-[rgba(242,242,245,0.46)] tabular-nums">
                      Chunk #{hit.id}
                    </span>
                    {typeof hit.page === 'number' && (
                      <button
                        type="button"
                        onClick={() => onInspectPage(hit.source, hit.page! + 1)}
                        className="inline-flex items-center gap-1 font-medium text-[#C9B8FF] hover:underline"
                      >
                        Browse page {hit.page + 1}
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
          <div className="glass-surface rounded-2xl p-5">
            <h2 className="text-[15px] font-semibold text-[#F2F2F5]">System readiness</h2>
            <p className="mt-0.5 text-xs text-[rgba(242,242,245,0.56)]">
              Live checks against the active runtime.
            </p>

            <div className="mt-4 space-y-2.5">
              {healthChecks.map((check) => {
                const Icon = check.icon;
                return (
                  <div
                    key={check.label}
                    className="flex items-start gap-3 rounded-xl border border-[rgba(242,242,245,0.08)] bg-[rgba(7,5,12,0.4)] p-3"
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[rgba(242,242,245,0.5)]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-[#F2F2F5]">{check.label}</p>
                        {check.ok ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C9B8FF]" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 shrink-0 text-[#FF6FA0]" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[rgba(242,242,245,0.56)]">
                        {check.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-surface rounded-2xl p-5">
            <h2 className="text-[14px] font-semibold text-[#F2F2F5]">Index parameters</h2>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-[rgba(242,242,245,0.08)] pb-2">
                <dt className="text-[rgba(242,242,245,0.56)]">Chunk size</dt>
                <dd className="font-mono font-medium text-[#F2F2F5] tabular-nums">
                  {stats?.chunkSizeConfig ?? 500} chars
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-[rgba(242,242,245,0.08)] pb-2">
                <dt className="text-[rgba(242,242,245,0.56)]">Chunk overlap</dt>
                <dd className="font-mono font-medium text-[#F2F2F5] tabular-nums">
                  {stats?.chunkOverlapConfig ?? 50} chars
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-[rgba(242,242,245,0.08)] pb-2">
                <dt className="text-[rgba(242,242,245,0.56)]">Total pages</dt>
                <dd className="font-mono font-medium text-[#F2F2F5] tabular-nums">
                  {stats?.totalPages ?? 0}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[rgba(242,242,245,0.56)]">Index payload</dt>
                <dd className="font-mono font-medium text-[#F2F2F5] tabular-nums">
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
