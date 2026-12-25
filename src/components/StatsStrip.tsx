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
          <div
            key={idx}
            className="h-[88px] animate-pulse rounded-2xl border border-[#E5EAF0] bg-white p-4 dark:border-[#1E344A] dark:bg-[#112132]"
          />
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: 'Total Documents',
      value: stats ? String(stats.totalDocuments) : '—',
      sub: 'Indexed PDFs',
      icon: FileText,
      iconBg: 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400',
    },
    {
      label: 'Total Chunks',
      value: stats ? stats.totalChunks.toLocaleString() : '—',
      sub: 'Knowledge Chunks',
      icon: Layers,
      iconBg: 'bg-[#E7F5F2] text-[#0F9D92] dark:bg-teal-950/60 dark:text-teal-300',
    },
    {
      label: 'Embedding Model',
      value: stats ? stats.embeddingModel : '—',
      sub: 'Sentence Transformers',
      icon: Cpu,
      iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
      compactValue: true,
    },
    {
      label: 'Vector DB Status',
      value: stats ? stats.vectorDbStatus : '—',
      sub: stats && stats.totalPages > 0 ? `${stats.totalPages} Pages Indexed` : 'Index Check',
      icon: ShieldCheck,
      iconBg:
        stats?.vectorDbStatus === 'Active'
          ? 'bg-emerald-50 text-[#16A34A] dark:bg-emerald-950/60 dark:text-emerald-400'
          : 'bg-red-50 text-[#DC2626] dark:bg-red-950/60 dark:text-red-400',
    },
    {
      label: 'Last Updated',
      value: formatLastUpdated(stats?.lastUpdated ?? null),
      sub: stats ? `${(stats.indexSizeBytes / (1024 * 1024)).toFixed(2)} MB Index` : 'Local Index',
      icon: CalendarDays,
      iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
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
            className="flex items-center gap-3.5 rounded-2xl border border-[#E5EAF0] bg-white p-4 shadow-[0_1px_2px_rgba(16,42,67,0.03)] transition-colors hover:border-[#C6D6E4] dark:border-[#1E344A] dark:bg-[#112132] dark:hover:border-slate-600"
          >
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${card.iconBg}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#64748B] dark:text-slate-400">
                {card.label}
              </p>
              <p
                className={`mt-0.5 truncate font-display font-bold tracking-tight text-[#102A43] tabular-nums dark:text-slate-50 ${
                  card.compactValue ? 'text-[15px]' : 'text-xl'
                }`}
              >
                {card.value}
              </p>
              <p className="truncate text-[11px] font-medium text-[#94A3B8] dark:text-slate-500">
                {card.sub}
              </p>
            </div>
          </div>
        );
      })}
    </section>
  );
}
