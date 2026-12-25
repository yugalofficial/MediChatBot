import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileText,
  Search,
  X,
} from 'lucide-react';
import { fetchDocumentPage } from '../services/api';
import type {
  DocumentPageChunk,
  DocumentSummary,
  KnowledgeBaseStats,
} from '../types/medichat';

interface DocumentLibraryViewProps {
  stats: KnowledgeBaseStats | null;
  initialBrowseTarget: { source: string; page: number } | null;
  onClearBrowseTarget: () => void;
}

export function DocumentLibraryView({
  stats,
  initialBrowseTarget,
  onClearBrowseTarget,
}: DocumentLibraryViewProps) {
  const [filterText, setFilterText] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Indexed' | 'Unindexed'>('all');

  const [browsingDoc, setBrowsingDoc] = useState<DocumentSummary | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const [pageChunks, setPageChunks] = useState<DocumentPageChunk[]>([]);
  const [pageLoading, setPageLoading] = useState(false);

  const documents = stats?.documents ?? [];

  const filteredDocs = documents.filter((doc) => {
    const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
    const q = filterText.trim().toLowerCase();
    const matchesText =
      !q ||
      doc.name.toLowerCase().includes(q) ||
      doc.originalPath.toLowerCase().includes(q);
    return matchesStatus && matchesText;
  });

  useEffect(() => {
    if (!initialBrowseTarget || documents.length === 0) return;
    const found = documents.find(
      (d) => d.name === initialBrowseTarget.source && d.status === 'Indexed'
    );
    if (found) {
      setBrowsingDoc(found);
      setCurrentPage(initialBrowseTarget.page);
      setPageInput(String(initialBrowseTarget.page));
    }
    onClearBrowseTarget();
  }, [initialBrowseTarget, documents, onClearBrowseTarget]);

  useEffect(() => {
    if (!browsingDoc) return;
    let active = true;
    setPageLoading(true);
    fetchDocumentPage(browsingDoc.name, currentPage)
      .then((chunks) => {
        if (active) setPageChunks(chunks);
      })
      .catch(() => {
        if (active) setPageChunks([]);
      })
      .finally(() => {
        if (active) setPageLoading(false);
      });
    return () => {
      active = false;
    };
  }, [browsingDoc, currentPage]);

  function openBrowser(doc: DocumentSummary, page = doc.minPage ?? 1) {
    setBrowsingDoc(doc);
    setCurrentPage(page);
    setPageInput(String(page));
  }

  function jumpToPage(next: number) {
    if (!browsingDoc) return;
    const min = browsingDoc.minPage ?? 1;
    const max = browsingDoc.maxPage ?? 1;
    const clamped = Math.max(min, Math.min(max, Math.floor(next)));
    setCurrentPage(clamped);
    setPageInput(String(clamped));
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#102A43] dark:text-slate-50">
          Document Library
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
          Inspect repository documents, indexing status, page coverage, and extracted text chunks.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E5EAF0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#1E344A] dark:bg-[#112132]">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter documents by name..."
            aria-label="Filter documents by name"
            className="w-full rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-[#102A43] placeholder:text-[#94A3B8] focus:border-[#0F9D92] focus:bg-white focus:outline-none dark:border-[#1E344A] dark:bg-[#0D1A28] dark:text-slate-100"
          />
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-[#E5EAF0] bg-[#F6F9FC] p-1 dark:border-[#1E344A] dark:bg-[#0D1A28]">
          {(['all', 'Indexed', 'Unindexed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-white text-[#102A43] shadow-sm dark:bg-[#183148] dark:text-white'
                  : 'text-[#64748B] hover:text-[#102A43] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {status === 'all' ? 'All Files' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Document Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filteredDocs.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-[#E5EAF0] bg-white p-10 text-center text-sm text-[#64748B] dark:border-[#1E344A] dark:bg-[#112132] dark:text-slate-400">
            No documents match your filter.
          </div>
        ) : (
          filteredDocs.map((doc) => (
            <article
              key={doc.name}
              className="flex flex-col justify-between rounded-2xl border border-[#E5EAF0] bg-white p-5 transition-colors hover:border-[#C2D4E3] dark:border-[#1E344A] dark:bg-[#112132] dark:hover:border-slate-600"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <div className="flex h-12 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 font-mono text-[10px] font-bold text-[#DC2626] ring-1 ring-red-200/70 dark:bg-red-950/50 dark:text-red-300 dark:ring-red-900/60">
                    {doc.fileType}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words font-display text-sm font-bold text-[#102A43] dark:text-slate-100">
                      {doc.name}
                    </h2>
                    <p className="mt-1 font-mono text-[11px] text-[#64748B] dark:text-slate-400">
                      {doc.originalPath} · {doc.status}
                    </p>
                  </div>
                </div>

                {doc.note && (
                  <p className="mt-3 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                    {doc.note}
                  </p>
                )}

                <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-[#E5EAF0] pt-4 text-xs dark:border-[#1E344A]">
                  <div>
                    <dt className="text-[#64748B] dark:text-slate-400">Pages</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-[#102A43] tabular-nums dark:text-slate-100">
                      {doc.pageCount > 0 ? `${doc.pageCount}` : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B] dark:text-slate-400">Chunks</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-[#102A43] tabular-nums dark:text-slate-100">
                      {doc.chunkCount > 0 ? doc.chunkCount.toLocaleString() : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B] dark:text-slate-400">Avg Size</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-[#102A43] tabular-nums dark:text-slate-100">
                      {doc.avgChunkChars > 0 ? `${doc.avgChunkChars} ch` : '—'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#E5EAF0] pt-4 dark:border-[#1E344A]">
                <span className="font-mono text-[11px] text-[#64748B] tabular-nums dark:text-slate-400">
                  {doc.minPage && doc.maxPage
                    ? `Range: p. ${doc.minPage}–${doc.maxPage}`
                    : 'Not in RAG index'}
                </span>

                {doc.status === 'Indexed' ? (
                  <button
                    type="button"
                    onClick={() => openBrowser(doc, doc.minPage ?? 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F9D92] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0C8077]"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Browse Pages
                  </button>
                ) : (
                  <span className="text-xs font-medium text-[#94A3B8]">Reference Only</span>
                )}
              </div>
            </article>
          ))
        )}
      </div>

      {/* Note about read-only safeguards */}
      <p className="rounded-xl border border-[#E5EAF0] bg-white px-4 py-3 text-xs text-[#64748B] dark:border-[#1E344A] dark:bg-[#112132] dark:text-slate-400">
        To preserve integrity of the existing medical reference index, destructive deletion and
        live PDF re-indexing are intentionally disabled in the web interface. Use the original
        ingestion pipeline (<code className="font-mono">create_memory_for_llm.py</code>) locally
        to rebuild the FAISS vector store from <code className="font-mono">data/*.pdf</code>.
      </p>

      {/* Interactive Page Browser Modal */}
      {browsingDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081523]/65 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="page-browser-title"
          onClick={() => setBrowsingDoc(null)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E5EAF0] bg-white shadow-2xl dark:border-[#1E344A] dark:bg-[#112132]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5EAF0] px-5 py-4 dark:border-[#1E344A]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-[#0F9D92] dark:text-teal-300" />
                  <h2
                    id="page-browser-title"
                    className="truncate font-display text-sm font-bold text-[#102A43] dark:text-slate-100"
                  >
                    {browsingDoc.name}
                  </h2>
                </div>
                <p className="mt-1 font-mono text-xs text-[#64748B] tabular-nums dark:text-slate-400">
                  Page {currentPage} of {browsingDoc.maxPage ?? 1} · {pageChunks.length} indexed
                  chunk{pageChunks.length === 1 ? '' : 's'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBrowsingDoc(null)}
                aria-label="Close page browser"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="custom-scrollbar flex-1 space-y-3 overflow-y-auto p-5">
              {pageLoading ? (
                <p className="py-10 text-center text-sm text-[#64748B] dark:text-slate-400">
                  Loading extracted chunks for page {currentPage}...
                </p>
              ) : pageChunks.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#64748B] dark:text-slate-400">
                  No indexed text chunks were stored for page {currentPage}.
                </p>
              ) : (
                pageChunks.map((chunk) => (
                  <article
                    key={chunk.id}
                    className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-4 dark:border-[#1E344A] dark:bg-[#0D1A28]"
                  >
                    <p className="mb-2 font-mono text-[11px] font-semibold text-[#0F9D92] tabular-nums dark:text-teal-300">
                      Chunk #{chunk.id} · Page {(chunk.page ?? 0) + 1}
                    </p>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[#172B4D] dark:text-slate-200">
                      {chunk.text}
                    </p>
                  </article>
                ))
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 border-t border-[#E5EAF0] bg-[#F6F9FC] px-4 py-3 sm:justify-between sm:px-5 dark:border-[#1E344A] dark:bg-[#0E1D2D]">
              <button
                type="button"
                disabled={currentPage <= (browsingDoc.minPage ?? 1)}
                onClick={() => jumpToPage(currentPage - 1)}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#102A43] hover:bg-slate-50 disabled:opacity-40 dark:border-[#1E344A] dark:bg-[#112132] dark:text-slate-100"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = Number(pageInput);
                  if (Number.isFinite(parsed)) jumpToPage(parsed);
                }}
                className="order-last flex w-full items-center justify-center gap-2 text-xs sm:order-none sm:w-auto"
              >
                <label htmlFor="jump-page-input" className="text-[#64748B] dark:text-slate-400">
                  Go to page
                </label>
                <input
                  id="jump-page-input"
                  type="number"
                  min={browsingDoc.minPage ?? 1}
                  max={browsingDoc.maxPage ?? 1}
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  className="w-20 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-center font-mono text-xs text-[#102A43] tabular-nums focus:border-[#0F9D92] focus:outline-none dark:border-[#1E344A] dark:bg-[#112132] dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="min-h-[36px] rounded-lg bg-[#102A43] px-3 py-1 text-xs font-semibold text-white hover:bg-[#173A58] dark:bg-[#0F9D92]"
                >
                  Go
                </button>
              </form>

              <button
                type="button"
                disabled={currentPage >= (browsingDoc.maxPage ?? 1)}
                onClick={() => jumpToPage(currentPage + 1)}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#102A43] hover:bg-slate-50 disabled:opacity-40 dark:border-[#1E344A] dark:bg-[#112132] dark:text-slate-100"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
