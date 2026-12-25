import {
  ArrowRight,
  BookOpen,
  Cpu,
  Database,
  ExternalLink,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { MediChatLogoMark } from './MediChatBrand';

interface AboutViewProps {
  onStartChat: () => void;
}

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'PDF Ingestion & Chunking',
    description:
      'Medical PDFs are parsed with PyPDFLoader and split into overlap-preserving 500-character chunks (50-character overlap) while keeping source filenames and page numbers.',
    icon: FileText,
  },
  {
    step: '02',
    title: 'Vector Index & Retrieval',
    description:
      'Chunks indexed with sentence-transformers/all-MiniLM-L6-v2 in FAISS are extracted into a fast web-ready BM25 retrieval index for top-K passage matching.',
    icon: Database,
  },
  {
    step: '03',
    title: 'Strict Grounded Synthesis',
    description:
      'Retrieved passages are injected into a deterministic (temperature 0.0) prompt template for Groq Llama 3.1 8B Instant or Gemini with mandatory refusal rules.',
    icon: Cpu,
  },
  {
    step: '04',
    title: 'Deduplicated Page Citations',
    description:
      'Every response includes a structured Sources & References panel with document names, exact page numbers, BM25 scores, and expandable verbatim excerpts.',
    icon: ShieldCheck,
  },
];

export function AboutView({ onStartChat }: AboutViewProps) {
  return (
    <div className="space-y-5">
      {/* Intro Header Card */}
      <section className="welcome-gradient rounded-2xl border border-[#DCECE9] p-6 sm:p-8 dark:border-[#1E344A]">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3">
              <MediChatLogoMark className="h-10 w-10" />
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-[#102A43] dark:text-slate-50">
                  About MediChat
                </h1>
                <p className="text-xs font-medium text-[#0F9D92] dark:text-teal-300">
                  Intelligent Medical Knowledge. Grounded Answers. Trusted Sources.
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#334155] dark:text-slate-300">
              MediChat is a Retrieval-Augmented Generation (RAG) medical knowledge assistant created
              by <strong>Yugal</strong>. It answers questions directly from curated medical
              reference documents and provides transparent page-level citations so every claim can
              be verified against the original source material.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onStartChat}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F9D92] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0C8077]"
            >
              <BookOpen className="h-4 w-4" />
              Open Chat
            </button>
            <a
              href="https://github.com/yugalofficial/Medical-Chatbot"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#102A43] transition-colors hover:bg-slate-50 dark:border-[#1E344A] dark:bg-[#112132] dark:text-slate-100"
            >
              GitHub Repo
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Architecture Pipeline */}
      <section className="rounded-2xl border border-[#E5EAF0] bg-white p-6 dark:border-[#1E344A] dark:bg-[#112132]">
        <h2 className="font-display text-lg font-bold text-[#102A43] dark:text-slate-100">
          RAG Architecture &amp; Documentation
        </h2>
        <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
          End-to-end flow from indexed medical encyclopedia PDFs to verifiable citation cards.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {PIPELINE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-4 dark:border-[#1E344A] dark:bg-[#0D1A28]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#0F9D92] tabular-nums dark:text-teal-300">
                    {item.step}
                  </span>
                  <Icon className="h-4 w-4 text-[#64748B] dark:text-slate-400" />
                </div>
                <h3 className="mt-2.5 font-display text-sm font-bold text-[#102A43] dark:text-slate-100">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick Help & Safety */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E5EAF0] bg-white p-6 dark:border-[#1E344A] dark:bg-[#112132]">
          <h2 className="font-display text-base font-bold text-[#102A43] dark:text-slate-100">
            How to Use MediChat Effectively
          </h2>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
            <li className="flex items-start gap-2">
              <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F9D92]" />
              <span>
                Ask clear medical reference questions (symptoms, treatments, definitions, or
                summaries).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F9D92]" />
              <span>
                Expand any card in <strong>Sources &amp; References</strong> or click{' '}
                <strong>View Details</strong> to inspect the verbatim retrieved excerpt.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F9D92]" />
              <span>
                Use <strong>Document Library → Browse Pages</strong> to read extracted text from
                pages 1–759 directly.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F9D92]" />
              <span>
                Adjust <strong>Top-K</strong> inside Settings or Medical Knowledge Base to retrieve
                narrower or broader passage context.
              </span>
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#D4E7E4] bg-[#F2FAF8] p-6 dark:border-teal-900/50 dark:bg-teal-950/25">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#0F9D92] dark:text-teal-300" />
            <h2 className="font-display text-base font-bold text-[#102A43] dark:text-teal-100">
              Medical Safety &amp; Limitations
            </h2>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
            MediChat is an informational assistant that answers using available medical documents.
            It does not diagnose conditions, prescribe treatments, or replace consultation with a
            qualified healthcare professional.
          </p>
          <p className="mt-2.5 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
            For medical emergencies or urgent symptoms, contact local emergency services or seek
            immediate licensed clinical care rather than relying on this application.
          </p>
        </section>
      </div>
    </div>
  );
}
