import { ArrowRight, BookOpen, Cpu, Database, ExternalLink, FileText, ShieldCheck } from 'lucide-react';
import { MediChatGradientMark } from './MediChatBrand';

interface AboutViewProps {
  onStartChat: () => void;
}

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'PDF ingestion & chunking',
    description:
      'Medical PDFs are split into overlap-preserving 500-character chunks (50-character overlap) while keeping source filenames and page numbers.',
    icon: FileText,
  },
  {
    step: '02',
    title: 'Vector index & retrieval',
    description:
      'Chunks indexed with all-MiniLM-L6-v2 in FAISS are exported into a fast BM25 retrieval index for top-K passage matching.',
    icon: Database,
  },
  {
    step: '03',
    title: 'Strict grounded synthesis',
    description:
      'Retrieved passages feed a deterministic (temperature 0.0) prompt for Groq Llama 3.1 8B Instant or Gemini with refusal rules.',
    icon: Cpu,
  },
  {
    step: '04',
    title: 'Deduplicated page citations',
    description:
      'Every reply links directly to clickable source chips with document names, exact page numbers, BM25 scores, and excerpts.',
    icon: ShieldCheck,
  },
];

export function AboutView({ onStartChat }: AboutViewProps) {
  return (
    <div className="space-y-6">
      <section className="glass-surface rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <MediChatGradientMark className="h-10 w-10" />
              <div>
                <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-[#F2F2F5]">
                  About MediChat
                </h1>
                <p className="text-xs text-[#C9B8FF]">
                  Citation-grounded medical document assistant
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[rgba(242,242,245,0.74)]">
              MediChat is a Retrieval-Augmented Generation (RAG) medical knowledge assistant created
              by <strong className="text-[#F2F2F5]">Yugal</strong>. It answers questions directly
              from curated medical reference documents and attaches page-level citations so every
              statement can be verified against its source.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onStartChat}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F2F2F5] px-4 py-2.5 text-sm font-medium text-[#07050C] transition-opacity hover:opacity-90"
            >
              <BookOpen className="h-4 w-4" />
              Open chat
            </button>
            <a
              href="https://github.com/yugalofficial/Medical-Chatbot"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(242,242,245,0.16)] px-4 py-2.5 text-sm font-medium text-[#F2F2F5] transition-colors hover:border-[rgba(201,184,255,0.4)] hover:bg-white/[0.04]"
            >
              GitHub repo
              <ExternalLink className="h-4 w-4" />
            </a>
            <a
              href="https://www.linkedin.com/in/yugalofficial"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(201,184,255,0.3)] bg-[rgba(201,184,255,0.08)] px-4 py-2.5 text-sm font-medium text-[#C9B8FF] transition-colors hover:border-[rgba(201,184,255,0.5)] hover:text-[#F2F2F5]"
            >
              LinkedIn: yugalofficial
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <section className="glass-surface rounded-2xl p-6">
        <h2 className="text-[16px] font-semibold text-[#F2F2F5]">RAG architecture</h2>
        <p className="mt-1 text-xs text-[rgba(242,242,245,0.56)]">
          End-to-end flow from indexed medical encyclopedia PDFs to verifiable citations.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {PIPELINE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col rounded-xl border border-[rgba(242,242,245,0.1)] bg-[rgba(7,5,12,0.45)] p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#C9B8FF] tabular-nums">
                    {item.step}
                  </span>
                  <Icon className="h-4 w-4 text-[rgba(242,242,245,0.48)]" />
                </div>
                <h3 className="mt-2.5 text-sm font-semibold text-[#F2F2F5]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[rgba(242,242,245,0.6)]">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="glass-surface rounded-2xl p-6">
          <h2 className="text-[15px] font-semibold text-[#F2F2F5]">
            Using MediChat effectively
          </h2>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[rgba(242,242,245,0.72)]">
            <li className="flex items-start gap-2">
              <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9B8FF]" />
              <span>
                Ask focused medical reference questions (symptoms, definitions, treatments, or
                summaries).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9B8FF]" />
              <span>
                Click any inline citation number or source pill below an answer to read the
                verbatim retrieved excerpt.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9B8FF]" />
              <span>
                Use <strong className="text-[#F2F2F5]">Document Library</strong> to browse
                extracted text from pages 1–759 directly.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C9B8FF]" />
              <span>
                Adjust <strong className="text-[#F2F2F5]">Top-K</strong> inside Settings or
                Knowledge Base to retrieve narrower or broader context.
              </span>
            </li>
          </ul>
        </section>

        <section className="glass-surface rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#C9B8FF]" />
            <h2 className="text-[15px] font-semibold text-[#F2F2F5]">
              Medical safety &amp; limitations
            </h2>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[rgba(242,242,245,0.72)]">
            MediChat is an informational assistant that answers using available medical documents.
            It does not diagnose conditions, prescribe treatments, or replace consultation with a
            qualified healthcare professional.
          </p>
          <p className="mt-2.5 text-xs leading-relaxed text-[rgba(242,242,245,0.72)]">
            For medical emergencies or urgent symptoms, contact local emergency services or seek
            immediate licensed clinical care.
          </p>
        </section>
      </div>
    </div>
  );
}
