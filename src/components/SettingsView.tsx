import { CheckCircle2, CircleDashed, Cpu, Database, ShieldCheck, SlidersHorizontal, Trash2 } from 'lucide-react';
import type { HealthStatus, KnowledgeBaseStats, PreferredProvider } from '../types/medichat';

const PROVIDER_OPTIONS: { value: PreferredProvider; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'gemini', label: 'Gemini' },
  { value: 'groq', label: 'Groq' },
  { value: 'grok', label: 'Grok' },
];

interface SettingsViewProps {
  showTimestamps: boolean;
  onToggleTimestamps: () => void;
  topK: number;
  onChangeTopK: (k: number) => void;
  preferredProvider: PreferredProvider;
  onChangePreferredProvider: (provider: PreferredProvider) => void;
  health: HealthStatus | null;
  stats: KnowledgeBaseStats | null;
  conversationCount: number;
  onRequestClearAll: () => void;
}

export function SettingsView({
  showTimestamps,
  onToggleTimestamps,
  topK,
  onChangeTopK,
  preferredProvider,
  onChangePreferredProvider,
  health,
  stats,
  conversationCount,
  onRequestClearAll,
}: SettingsViewProps) {
  const providerRows = [
    {
      name: 'Google Gemini',
      envVar: 'GEMINI_API_KEY',
      configured: Boolean(health?.providers.geminiConfigured),
      model: 'gemini-2.5-flash',
    },
    {
      name: 'Groq Cloud',
      envVar: 'GROQ_API_KEY',
      configured: Boolean(health?.providers.groqConfigured),
      model: 'llama-3.1-8b-instant',
    },
    {
      name: 'xAI Grok',
      envVar: 'XAI_API_KEY',
      configured: Boolean(health?.providers.grokConfigured),
      model: 'grok-3-mini',
    },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold tracking-[-0.04em] text-[#F2F2F5]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[rgba(242,242,245,0.64)]">
          Manage local preferences and inspect backend RAG configuration. API keys are never
          exposed to the browser.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* General Preferences */}
        <section className="glass-surface rounded-2xl p-5">
          <div className="flex items-center gap-2 border-b border-[rgba(242,242,245,0.1)] pb-3.5">
            <SlidersHorizontal className="h-4 w-4 text-[#C9B8FF]" />
            <h2 className="text-[15px] font-semibold text-[#F2F2F5]">Preferences</h2>
          </div>

          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#F2F2F5]">Show message timestamps</p>
                <p className="text-xs text-[rgba(242,242,245,0.56)]">
                  Display send times beneath messages.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={showTimestamps}
                onClick={onToggleTimestamps}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                  showTimestamps
                    ? 'border-[rgba(201,184,255,0.5)] bg-[rgba(123,92,255,0.65)]'
                    : 'border-[rgba(242,242,245,0.16)] bg-[rgba(242,242,245,0.08)]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-[#F2F2F5] transition-transform ${
                    showTimestamps ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[rgba(242,242,245,0.08)] pt-4">
              <div>
                <p className="text-sm font-medium text-[#F2F2F5]">Local conversation history</p>
                <p className="text-xs text-[rgba(242,242,245,0.56)] tabular-nums">
                  {conversationCount} conversation{conversationCount === 1 ? '' : 's'} stored in
                  this browser.
                </p>
              </div>
              <button
                type="button"
                disabled={conversationCount === 0}
                onClick={onRequestClearAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(255,111,160,0.3)] bg-[rgba(255,111,160,0.08)] px-3.5 py-2 text-xs font-medium text-[#FF6FA0] hover:bg-[rgba(255,111,160,0.16)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </div>
        </section>

        {/* AI Configuration */}
        <section className="glass-surface rounded-2xl p-5">
          <div className="flex items-center gap-2 border-b border-[rgba(242,242,245,0.1)] pb-3.5">
            <Cpu className="h-4 w-4 text-[#C9B8FF]" />
            <h2 className="text-[15px] font-semibold text-[#F2F2F5]">Retrieval &amp; model</h2>
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-xs text-[rgba(242,242,245,0.56)]">Active provider</dt>
              <dd className="font-mono text-xs font-medium text-[#F2F2F5]">
                {health?.activeProvider ?? 'Checking…'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[rgba(242,242,245,0.08)] pt-3">
              <dt className="text-xs text-[rgba(242,242,245,0.56)]">Active model</dt>
              <dd className="font-mono text-xs font-medium text-[#F2F2F5]">
                {health?.activeModel ?? 'Checking…'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[rgba(242,242,245,0.08)] pt-3">
              <dt className="text-xs text-[rgba(242,242,245,0.56)]">Temperature</dt>
              <dd className="font-mono text-xs font-medium text-[#F2F2F5] tabular-nums">
                {health ? health.temperature.toFixed(1) : '0.0'} (deterministic)
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[rgba(242,242,245,0.08)] pt-3">
              <dt className="text-xs text-[rgba(242,242,245,0.56)]">Source embeddings</dt>
              <dd className="font-mono text-xs font-medium text-[#F2F2F5]">
                {stats?.embeddingModel ?? 'all-MiniLM-L6-v2'}
              </dd>
            </div>

            <div className="border-t border-[rgba(242,242,245,0.08)] pt-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#F2F2F5]">
                  Preferred provider routing
                </span>
                <span className="font-mono text-[11px] text-[rgba(242,242,245,0.52)]">
                  Failover active
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Preferred AI provider"
                className="mt-2.5 grid grid-cols-4 gap-1 rounded-xl border border-[rgba(242,242,245,0.12)] bg-[rgba(7,5,12,0.55)] p-1"
              >
                {PROVIDER_OPTIONS.map((opt) => {
                  const selected = preferredProvider === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onChangePreferredProvider(opt.value)}
                      className={`rounded-lg px-2 py-1.5 text-xs font-medium transition-all ${
                        selected
                          ? 'bg-[rgba(201,184,255,0.22)] text-[#F2F2F5] shadow-sm'
                          : 'text-[rgba(242,242,245,0.56)] hover:text-[#F2F2F5]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 space-y-2">
                {providerRows.map((row) => (
                  <div
                    key={row.envVar}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[rgba(242,242,245,0.08)] bg-[rgba(7,5,12,0.4)] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#F2F2F5]">{row.name}</p>
                      <p className="truncate font-mono text-[10px] text-[rgba(242,242,245,0.46)]">
                        {row.model} · {row.envVar}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                        row.configured
                          ? 'border-[rgba(201,184,255,0.38)] bg-[rgba(201,184,255,0.12)] text-[#C9B8FF]'
                          : 'border-[rgba(242,242,245,0.12)] bg-white/5 text-[rgba(242,242,245,0.48)]'
                      }`}
                    >
                      {row.configured ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <CircleDashed className="h-3 w-3" />
                      )}
                      {row.configured ? 'Configured' : 'Not set'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-[rgba(242,242,245,0.08)] pt-4">
              <div className="flex items-center justify-between">
                <label htmlFor="topk-range" className="text-xs font-medium text-[#F2F2F5]">
                  Retrieved context passages (Top-K)
                </label>
                <span className="font-mono text-xs font-semibold text-[#C9B8FF] tabular-nums">
                  k = {topK}
                </span>
              </div>
              <input
                id="topk-range"
                type="range"
                min={1}
                max={6}
                step={1}
                value={topK}
                onChange={(e) => onChangeTopK(Number(e.target.value))}
                className="mt-2.5 w-full accent-[#C9B8FF]"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-[rgba(242,242,245,0.44)]">
                <span>1 (focused)</span>
                <span>3 (default)</span>
                <span>6 (broad)</span>
              </div>
            </div>
          </dl>
        </section>

        {/* Knowledge Base Info */}
        <section className="glass-surface rounded-2xl p-5">
          <div className="flex items-center gap-2 border-b border-[rgba(242,242,245,0.1)] pb-3.5">
            <Database className="h-4 w-4 text-[#C9B8FF]" />
            <h2 className="text-[15px] font-semibold text-[#F2F2F5]">Knowledge base</h2>
          </div>

          <dl className="mt-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[rgba(242,242,245,0.56)]">Retriever engine</dt>
              <dd className="font-mono font-medium text-[#F2F2F5]">
                {stats?.retrieverEngine ?? 'FAISS Export + BM25 Index'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[rgba(242,242,245,0.08)] pt-3">
              <dt className="text-[rgba(242,242,245,0.56)]">Indexed documents</dt>
              <dd className="font-mono font-medium text-[#F2F2F5] tabular-nums">
                {stats?.totalDocuments ?? '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[rgba(242,242,245,0.08)] pt-3">
              <dt className="text-[rgba(242,242,245,0.56)]">Total chunks</dt>
              <dd className="font-mono font-medium text-[#F2F2F5] tabular-nums">
                {stats ? stats.totalChunks.toLocaleString() : '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[rgba(242,242,245,0.08)] pt-3">
              <dt className="text-[rgba(242,242,245,0.56)]">Vector store status</dt>
              <dd
                className={`font-mono font-medium ${
                  stats?.vectorDbStatus === 'Active' ? 'text-[#C9B8FF]' : 'text-[#FF6FA0]'
                }`}
              >
                {stats?.vectorDbStatus ?? 'Checking…'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Privacy & Security */}
        <section className="glass-surface rounded-2xl p-5">
          <div className="flex items-center gap-2 border-b border-[rgba(242,242,245,0.1)] pb-3.5">
            <ShieldCheck className="h-4 w-4 text-[#C9B8FF]" />
            <h2 className="text-[15px] font-semibold text-[#F2F2F5]">Privacy &amp; security</h2>
          </div>

          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[rgba(242,242,245,0.72)]">
            <li>
              <strong className="text-[#F2F2F5]">API key protection:</strong> Server-side LLM
              credentials (<code className="font-mono">GEMINI_API_KEY</code>,{' '}
              <code className="font-mono">GROQ_API_KEY</code>,{' '}
              <code className="font-mono">XAI_API_KEY</code>) are read only from server environment
              variables and never exposed to the browser or bundled into GitHub Pages.
            </li>
            <li>
              <strong className="text-[#F2F2F5]">GitHub Pages live proxy:</strong> To enable live AI
              answers from GitHub Pages, deploy the Express backend with your secrets and{' '}
              <code className="font-mono">ALLOWED_ORIGIN</code>, then set the public{' '}
              <code className="font-mono">VITE_API_BASE_URL</code> at build time.
            </li>
            <li>
              <strong className="text-[#F2F2F5]">Local chat storage:</strong> Conversation history
              stays only inside this browser&apos;s{' '}
              <code className="font-mono">localStorage</code>.
            </li>
            <li>
              <strong className="text-[#F2F2F5]">Context grounding:</strong> Out-of-syllabus queries
              are stopped early to save tokens, and only compacted retrieved PDF excerpts are sent
              to the model.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
