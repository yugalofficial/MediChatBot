import { Cpu, Database, Moon, ShieldCheck, SlidersHorizontal, Sun, Trash2 } from 'lucide-react';
import type { HealthStatus, KnowledgeBaseStats } from '../types/medichat';

interface SettingsViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  showTimestamps: boolean;
  onToggleTimestamps: () => void;
  topK: number;
  onChangeTopK: (k: number) => void;
  health: HealthStatus | null;
  stats: KnowledgeBaseStats | null;
  conversationCount: number;
  onRequestClearAll: () => void;
}

export function SettingsView({
  isDark,
  onToggleTheme,
  showTimestamps,
  onToggleTimestamps,
  topK,
  onChangeTopK,
  health,
  stats,
  conversationCount,
  onRequestClearAll,
}: SettingsViewProps) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#102A43] dark:text-slate-50">
          Settings &amp; Configuration
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
          Customize interface preferences and inspect verified backend RAG configuration. API key
          values are never exposed to the browser.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* General Preferences */}
        <section className="rounded-2xl border border-[#E5EAF0] bg-white p-5 dark:border-[#1E344A] dark:bg-[#112132]">
          <div className="flex items-center gap-2 border-b border-[#E5EAF0] pb-3.5 dark:border-[#1E344A]">
            <SlidersHorizontal className="h-4 w-4 text-[#0F9D92] dark:text-teal-300" />
            <h2 className="font-display text-base font-bold text-[#102A43] dark:text-slate-100">
              General
            </h2>
          </div>

          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#102A43] dark:text-slate-100">
                  Appearance
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Switch between light clinical and dark navy surfaces.
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E5EAF0] bg-[#F6F9FC] px-3.5 py-2 text-xs font-semibold text-[#102A43] hover:border-[#0F9D92] dark:border-[#1E344A] dark:bg-[#0D1A28] dark:text-slate-100"
              >
                {isDark ? <Moon className="h-4 w-4 text-teal-300" /> : <Sun className="h-4 w-4 text-amber-500" />}
                {isDark ? 'Dark Mode' : 'Light Mode'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[#E5EAF0] pt-4 dark:border-[#1E344A]">
              <div>
                <p className="text-sm font-semibold text-[#102A43] dark:text-slate-100">
                  Show Message Timestamps
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Display exact send times beneath chat bubbles.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={showTimestamps}
                onClick={onToggleTimestamps}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  showTimestamps ? 'bg-[#0F9D92]' : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    showTimestamps ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[#E5EAF0] pt-4 dark:border-[#1E344A]">
              <div>
                <p className="text-sm font-semibold text-[#102A43] dark:text-slate-100">
                  Local Conversation History
                </p>
                <p className="text-xs text-[#64748B] dark:text-slate-400 tabular-nums">
                  {conversationCount} conversation{conversationCount === 1 ? '' : 's'} stored in
                  this browser.
                </p>
              </div>
              <button
                type="button"
                disabled={conversationCount === 0}
                onClick={onRequestClearAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-900/60 dark:bg-[#0D1A28] dark:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </div>
        </section>

        {/* AI Configuration */}
        <section className="rounded-2xl border border-[#E5EAF0] bg-white p-5 dark:border-[#1E344A] dark:bg-[#112132]">
          <div className="flex items-center gap-2 border-b border-[#E5EAF0] pb-3.5 dark:border-[#1E344A]">
            <Cpu className="h-4 w-4 text-[#2563EB] dark:text-blue-400" />
            <h2 className="font-display text-base font-bold text-[#102A43] dark:text-slate-100">
              AI Configuration
            </h2>
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-xs text-[#64748B] dark:text-slate-400">Active Provider</dt>
              <dd className="font-mono text-xs font-semibold text-[#102A43] dark:text-slate-100">
                {health?.activeProvider ?? 'Checking...'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[#E5EAF0] pt-3 dark:border-[#1E344A]">
              <dt className="text-xs text-[#64748B] dark:text-slate-400">Active Model</dt>
              <dd className="font-mono text-xs font-semibold text-[#102A43] dark:text-slate-100">
                {health?.activeModel ?? 'Checking...'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[#E5EAF0] pt-3 dark:border-[#1E344A]">
              <dt className="text-xs text-[#64748B] dark:text-slate-400">Temperature</dt>
              <dd className="font-mono text-xs font-semibold text-[#102A43] tabular-nums dark:text-slate-100">
                {health ? health.temperature.toFixed(1) : '0.0'} (deterministic)
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[#E5EAF0] pt-3 dark:border-[#1E344A]">
              <dt className="text-xs text-[#64748B] dark:text-slate-400">Source Embeddings</dt>
              <dd className="font-mono text-xs font-semibold text-[#102A43] dark:text-slate-100">
                {stats?.embeddingModel ?? 'all-MiniLM-L6-v2'}
              </dd>
            </div>

            <div className="border-t border-[#E5EAF0] pt-4 dark:border-[#1E344A]">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="topk-range"
                  className="text-xs font-semibold text-[#102A43] dark:text-slate-100"
                >
                  Retrieved Context Passages (Top-K)
                </label>
                <span className="font-mono text-xs font-bold text-[#0F9D92] tabular-nums dark:text-teal-300">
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
                className="mt-2 w-full accent-[#0F9D92]"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-[#94A3B8]">
                <span>1 (focused)</span>
                <span>3 (default)</span>
                <span>6 (broad)</span>
              </div>
            </div>
          </dl>
        </section>

        {/* Knowledge Base Info */}
        <section className="rounded-2xl border border-[#E5EAF0] bg-white p-5 dark:border-[#1E344A] dark:bg-[#112132]">
          <div className="flex items-center gap-2 border-b border-[#E5EAF0] pb-3.5 dark:border-[#1E344A]">
            <Database className="h-4 w-4 text-[#0F9D92] dark:text-teal-300" />
            <h2 className="font-display text-base font-bold text-[#102A43] dark:text-slate-100">
              Knowledge Base
            </h2>
          </div>

          <dl className="mt-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#64748B] dark:text-slate-400">Retriever Engine</dt>
              <dd className="font-mono font-semibold text-[#102A43] dark:text-slate-100">
                {stats?.retrieverEngine ?? 'FAISS Export + BM25 Index'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[#E5EAF0] pt-3 dark:border-[#1E344A]">
              <dt className="text-[#64748B] dark:text-slate-400">Indexed Documents</dt>
              <dd className="font-mono font-semibold text-[#102A43] tabular-nums dark:text-slate-100">
                {stats?.totalDocuments ?? '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[#E5EAF0] pt-3 dark:border-[#1E344A]">
              <dt className="text-[#64748B] dark:text-slate-400">Total Chunks</dt>
              <dd className="font-mono font-semibold text-[#102A43] tabular-nums dark:text-slate-100">
                {stats ? stats.totalChunks.toLocaleString() : '—'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[#E5EAF0] pt-3 dark:border-[#1E344A]">
              <dt className="text-[#64748B] dark:text-slate-400">Vector Store Status</dt>
              <dd
                className={`font-mono font-semibold ${
                  stats?.vectorDbStatus === 'Active'
                    ? 'text-[#16A34A] dark:text-emerald-400'
                    : 'text-[#DC2626] dark:text-red-400'
                }`}
              >
                {stats?.vectorDbStatus ?? 'Checking...'}
              </dd>
            </div>
          </dl>
        </section>

        {/* Privacy & Security */}
        <section className="rounded-2xl border border-[#D4E7E4] bg-[#F2FAF8] p-5 dark:border-teal-900/50 dark:bg-teal-950/25">
          <div className="flex items-center gap-2 border-b border-[#D4E7E4] pb-3.5 dark:border-teal-900/50">
            <ShieldCheck className="h-4 w-4 text-[#0F9D92] dark:text-teal-300" />
            <h2 className="font-display text-base font-bold text-[#102A43] dark:text-teal-100">
              Privacy &amp; Security
            </h2>
          </div>

          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
            <li>
              <strong className="text-[#102A43] dark:text-white">API Key Protection:</strong> All
              LLM credentials (<code className="font-mono">GROQ_API_KEY</code>,{' '}
              <code className="font-mono">GEMINI_API_KEY</code>) are read exclusively on the
              server side and never sent to the browser.
            </li>
            <li>
              <strong className="text-[#102A43] dark:text-white">Local Chat Storage:</strong>{' '}
              Conversation history is saved only inside this browser&apos;s{' '}
              <code className="font-mono">localStorage</code>; clearing site data removes it
              permanently.
            </li>
            <li>
              <strong className="text-[#102A43] dark:text-white">Context Grounding:</strong> Queries
              are sent with retrieved document passages to your configured LLM provider solely to
              generate cited responses.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
