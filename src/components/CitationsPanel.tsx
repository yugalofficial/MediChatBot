import { useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  FileText,
  ExternalLink,
} from 'lucide-react';
import type { SourcePassage } from '../types/medichat';

function deduplicateSources(passages: SourcePassage[]): SourcePassage[] {
  const seen = new Set<string>();
  const unique: SourcePassage[] = [];
  for (const p of passages) {
    const key = `${p.source}::${p.page ?? 'none'}`;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(p);
  }
  return unique;
}

interface SourceCitationsProps {
  passages: SourcePassage[];
  onViewDetails: () => void;
  onInspectPage?: (source: string, page: number) => void;
}

export function SourceCitations({
  passages,
  onViewDetails,
  onInspectPage,
}: SourceCitationsProps) {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const uniqueSources = deduplicateSources(passages);

  if (uniqueSources.length === 0) return null;

  return (
    <div className="mt-4 border-t border-[#E5EAF0] pt-3.5 dark:border-[#1E344A]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300">
            <FileText className="h-3 w-3" />
          </span>
          <h4 className="font-display text-xs font-semibold text-[#102A43] dark:text-slate-100">
            Sources &amp; References{' '}
            <span className="font-mono font-normal text-[#64748B] tabular-nums dark:text-slate-400">
              ({uniqueSources.length})
            </span>
          </h4>
        </div>

        <button
          type="button"
          onClick={onViewDetails}
          className="text-xs font-semibold text-[#2563EB] transition-colors hover:text-[#1D4ED8] hover:underline dark:text-teal-300 dark:hover:text-teal-200"
        >
          View Details ↑
        </button>
      </div>

      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {uniqueSources.map((src, idx) => {
          const itemKey = `${src.source}-${src.page ?? 'na'}-${idx}`;
          const isExpanded = expandedKey === itemKey;
          const refNumber = String(idx + 1).padStart(2, '0');
          const pageLabel = typeof src.page === 'number' ? `Page ${src.page + 1}` : 'Page N/A';

          return (
            <div
              key={itemKey}
              className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] transition-colors hover:border-[#C7D7E6] dark:border-[#1E344A] dark:bg-[#0D1A28] dark:hover:border-slate-600"
            >
              <button
                type="button"
                onClick={() => setExpandedKey(isExpanded ? null : itemKey)}
                aria-expanded={isExpanded}
                className="flex w-full items-start gap-2.5 p-3 text-left"
              >
                <span className="mt-0.5 flex h-8 w-7 shrink-0 items-center justify-center rounded-md bg-red-50 font-mono text-[9px] font-bold text-[#DC2626] ring-1 ring-red-200/80 dark:bg-red-950/50 dark:text-red-300 dark:ring-red-900/60">
                  PDF
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] font-semibold text-[#0F9D92] dark:text-teal-300">
                      [{refNumber}]
                    </span>
                    <p className="truncate text-xs font-semibold text-[#102A43] dark:text-slate-100">
                      {src.source}
                    </p>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] font-medium text-[#2563EB] tabular-nums dark:text-sky-300">
                    {pageLabel}
                  </p>
                  <p className="mt-1 line-clamp-1 text-[11px] text-[#64748B] dark:text-slate-400">
                    {src.excerpt}
                  </p>
                </div>

                {isExpanded ? (
                  <ChevronUp className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
                ) : (
                  <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" />
                )}
              </button>

              {isExpanded && (
                <div className="border-t border-[#E5EAF0] px-3 pb-3 pt-2.5 dark:border-[#1E344A]">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-slate-400">
                    Retrieved Passage Excerpt
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-[#172B4D] dark:text-slate-200">
                    {src.excerpt}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-[#64748B] tabular-nums dark:text-slate-400">
                      Chunk #{src.id} · Score {src.score.toFixed(2)}
                    </span>
                    {onInspectPage && typeof src.page === 'number' && (
                      <button
                        type="button"
                        onClick={() => onInspectPage(src.source, src.page! + 1)}
                        className="inline-flex items-center gap-1 font-medium text-[#0F9D92] hover:underline dark:text-teal-300"
                      >
                        Open Page {src.page + 1}
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface SourceDetailsInspectorProps {
  passages: SourcePassage[];
  onBack: () => void;
  onInspectPage?: (source: string, page: number) => void;
}

export function SourceDetailsInspector({
  passages,
  onBack,
  onInspectPage,
}: SourceDetailsInspectorProps) {
  return (
    <div className="flex flex-col rounded-2xl border border-[#E5EAF0] bg-white p-4 shadow-[0_1px_2px_rgba(16,42,67,0.03)] dark:border-[#1E344A] dark:bg-[#112132]">
      <div className="flex items-center justify-between gap-2 border-b border-[#E5EAF0] pb-3 dark:border-[#1E344A]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F9D92] hover:underline dark:text-teal-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Overview
        </button>
        <span className="font-mono text-[11px] text-[#64748B] tabular-nums dark:text-slate-400">
          {passages.length} retrieved
        </span>
      </div>

      <h3 className="mt-3 font-display text-sm font-bold text-[#102A43] dark:text-slate-100">
        Retrieved Source Excerpts
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
        Exact passages passed to the language model to ground this response.
      </p>

      <div className="custom-scrollbar mt-3 max-h-[540px] space-y-3 overflow-y-auto pr-0.5">
        {passages.map((p, idx) => (
          <article
            key={`${p.id}-${idx}`}
            className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-3.5 dark:border-[#1E344A] dark:bg-[#0D1A28]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#E5EAF0] pb-2 dark:border-[#1E344A]">
              <span className="font-mono text-[11px] font-semibold text-[#0F9D92] dark:text-teal-300">
                [{String(idx + 1).padStart(2, '0')}]
              </span>
              <span className="truncate text-[11px] font-semibold text-[#102A43] dark:text-slate-100">
                {p.source}
              </span>
              <span className="shrink-0 font-mono text-[11px] text-[#2563EB] tabular-nums dark:text-sky-300">
                {typeof p.page === 'number' ? `p. ${p.page + 1}` : 'N/A'}
              </span>
            </div>
            <p className="mt-2.5 whitespace-pre-line text-xs leading-relaxed text-[#172B4D] dark:text-slate-200">
              {p.excerpt}
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-2 text-[10px]">
              <span className="font-mono text-[#64748B] tabular-nums dark:text-slate-400">
                Chunk #{p.id} · BM25 {p.score.toFixed(2)}
              </span>
              {onInspectPage && typeof p.page === 'number' && (
                <button
                  type="button"
                  onClick={() => onInspectPage(p.source, p.page! + 1)}
                  className="font-semibold text-[#0F9D92] hover:underline dark:text-teal-300"
                >
                  Browse Page
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
