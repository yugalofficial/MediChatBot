import { CalendarDays, Cpu, FileText, Layers, ShieldCheck } from 'lucide-react';
import type { KnowledgeBaseStats } from '../types/medichat';

interface StatsStripProps {
  stats: KnowledgeBaseStats | null;
  loading: boolean;
}

function formatLastUpdated(iso: string | null): string {
  if (!iso) return 'Unavailable';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unavailable';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function StatsStrip({ stats, loading }: StatsStripProps) {
  if (loading && !stats) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="glass-surface h-[84px] animate-pulse rounded-2xl p-4" />
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: 'Total documents',
      value: stats ? String(stats.totalDocuments) : '—',
      sub: 'Indexed PDFs',
      icon: FileText,
    },
    {
      label: 'Total chunks',
      value: stats ? stats.totalChunks.toLocaleString() : '—',
      sub: 'Knowledge chunks',
      icon: Layers,
    },
    {
      label: 'Embedding model',
      value: stats ? stats.embeddingModel : '—',
      sub: 'Sentence transformers',
      icon: Cpu,
      compactValue: true,
    },
    {
      label: 'Vector DB status',
      value: stats ? stats.vectorDbStatus : '—',
      sub: stats && stats.totalPages > 0 ? `${stats.totalPages} pages indexed` : 'Index check',
      icon: ShieldCheck,
    },
    {
      label: 'Last updated',
      value: formatLastUpdated(stats?.lastUpdated ?? null),
      sub: stats ? `${(stats.indexSizeBytes / (1024 * 1024)).toFixed(2)} MB index` : 'Local index',
      icon: CalendarDays,
      compactValue: true,
    },
  ];

  return (
    <section
      aria-label="Knowledge base metrics"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="glass-surface flex items-center gap-3 rounded-2xl p-4 transition-colors hover:border-[rgba(201,184,255,0.28)]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[rgba(242,242,245,0.1)] bg-[rgba(201,184,255,0.08)] text-[#C9B8FF]">
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[rgba(242,242,245,0.56)]">
                {card.label}
              </p>
              <p
                className={`mt-0.5 truncate font-semibold tracking-tight text-[#F2F2F5] tabular-nums ${
                  card.compactValue ? 'text-[14px]' : 'text-[18px]'
                }`}
              >
                {card.value}
              </p>
              <p className="truncate text-[11px] text-[rgba(242,242,245,0.44)]">{card.sub}</p>
            </div>
          </div>
        );
      })}
    </section>
  );
}
