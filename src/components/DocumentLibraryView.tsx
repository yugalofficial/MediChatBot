import { useEffect, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, FileText, Search, X } from 'lucide-react';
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
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold tracking-[-0.04em] text-[#F2F2F5]">
          Document Library
        </h1>
        <p className="mt-1 text-sm text-[rgba(242,242,245,0.64)]">
          Inspect repository documents, indexing status, page coverage, and extracted text chunks.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="glass-surface flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[rgba(242,242,245,0.4)]" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter documents by name…"
            aria-label="Filter documents by name"
            className="w-full rounded-xl border border-[rgba(242,242,245,0.12)] bg-[rgba(7,5,12,0.5)] py-2 pl-9 pr-3 text-sm text-[#F2F2F5] placeholder:text-[rgba(242,242,245,0.4)] focus:border-[rgba(201,184,255,0.4)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-[rgba(242,242,245,0.12)] bg-[rgba(7,5,12,0.45)] p-1">
          {(['all', 'Indexed', 'Unindexed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === status
                  ? 'bg-[rgba(201,184,255,0.18)] text-[#F2F2F5]'
                  : 'text-[rgba(242,242,245,0.56)] hover:text-[#F2F2F5]'
              }`}
            >
              {status === 'all' ? 'All files' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Document Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filteredDocs.length === 0 ? (
          <div className="glass-surface col-span-full rounded-2xl p-10 text-center text-sm text-[rgba(242,242,245,0.56)]">
            No documents match your filter.
          </div>
        ) : (
          filteredDocs.map((doc) => (
            <article
              key={doc.name}
              className="glass-surface flex flex-col justify-between rounded-2xl p-5 transition-colors hover:border-[rgba(201,184,255,0.28)]"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-10 shrink-0 items-center justify-center rounded-lg border border-[rgba(255,111,160,0.28)] bg-[rgba(255,111,160,0.1)] font-mono text-[10px] font-semibold text-[#FF6FA0]">
                    {doc.fileType}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words text-sm font-semibold text-[#F2F2F5]">
                      {doc.name}
                    </h2>
                    <p className="mt-1 font-mono text-[11px] text-[rgba(242,242,245,0.52)]">
                      {doc.originalPath} · {doc.status}
                    </p>
                  </div>
                </div>

                {doc.note && (
                  <p className="mt-3 text-xs leading-relaxed text-[rgba(242,242,245,0.62)]">
                    {doc.note}
                  </p>
                )}

                <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-[rgba(242,242,245,0.08)] pt-4 text-xs">
                  <div>
                    <dt className="text-[rgba(242,242,245,0.5)]">Pages</dt>
                    <dd className="mt-0.5 font-mono font-medium text-[#F2F2F5] tabular-nums">
                      {doc.pageCount > 0 ? `${doc.pageCount}` : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[rgba(242,242,245,0.5)]">Chunks</dt>
                    <dd className="mt-0.5 font-mono font-medium text-[#F2F2F5] tabular-nums">
                      {doc.chunkCount > 0 ? doc.chunkCount.toLocaleString() : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[rgba(242,242,245,0.5)]">Avg size</dt>
                    <dd className="mt-0.5 font-mono font-medium text-[#F2F2F5] tabular-nums">
                      {doc.avgChunkChars > 0 ? `${doc.avgChunkChars} ch` : '—'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-[rgba(242,242,245,0.08)] pt-4">
                <span className="font-mono text-[11px] text-[rgba(242,242,245,0.5)] tabular-nums">
                  {doc.minPage && doc.maxPage
                    ? `Range: p. ${doc.minPage}–${doc.maxPage}`
                    : 'Not in RAG index'}
                </span>

                {doc.status === 'Indexed' ? (
                  <button
                    type="button"
                    onClick={() => openBrowser(doc, doc.minPage ?? 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#F2F2F5] px-3.5 py-2 text-xs font-medium text-[#07050C] transition-opacity hover:opacity-90"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Browse pages
                  </button>
                ) : (
                  <span className="text-xs text-[rgba(242,242,245,0.44)]">Reference only</span>
                )}
              </div>
            </article>
          ))
        )}
      </div>

      <p className="glass-surface rounded-xl px-4 py-3 text-xs leading-relaxed text-[rgba(242,242,245,0.58)]">
        To preserve integrity of the existing medical reference index, live deletion and PDF
        re-indexing are disabled in the browser UI. Rebuild the index offline from{' '}
        <code className="font-mono text-[rgba(242,242,245,0.8)]">data/*.pdf</code> to update
        indexed documents.
      </p>

      {/* Interactive Page Browser Modal */}
      {browsingDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[3px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="page-browser-title"
          onClick={() => setBrowsingDoc(null)}
        >
          <div
            className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[rgba(242,242,245,0.14)] bg-[#120D1D] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[rgba(242,242,245,0.1)] px-5 py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-[#C9B8FF]" />
                  <h2
                    id="page-browser-title"
                    className="truncate text-sm font-semibold text-[#F2F2F5]"
                  >
                    {browsingDoc.name}
                  </h2>
                </div>
                <p className="mt-1 font-mono text-xs text-[rgba(242,242,245,0.52)] tabular-nums">
                  Page {currentPage} of {browsingDoc.maxPage ?? 1} · {pageChunks.length} indexed
                  chunk{pageChunks.length === 1 ? '' : 's'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBrowsingDoc(null)}
                aria-label="Close page browser"
                className="rounded-lg p-1.5 text-[rgba(242,242,245,0.56)] hover:bg-white/10 hover:text-[#F2F2F5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="quiet-scroll flex-1 space-y-3 overflow-y-auto p-5">
              {pageLoading ? (
                <p className="py-10 text-center text-sm text-[rgba(242,242,245,0.56)]">
                  Loading extracted chunks for page {currentPage}…
                </p>
              ) : pageChunks.length === 0 ? (
                <p className="py-10 text-center text-sm text-[rgba(242,242,245,0.56)]">
                  No indexed text chunks were stored for page {currentPage}.
                </p>
              ) : (
                pageChunks.map((chunk) => (
                  <article
                    key={chunk.id}
                    className="rounded-xl border border-[rgba(242,242,245,0.1)] bg-[rgba(7,5,12,0.55)] p-4"
                  >
                    <p className="mb-2 font-mono text-[11px] font-medium text-[#C9B8FF] tabular-nums">
                      Chunk #{chunk.id} · Page {(chunk.page ?? 0) + 1}
                    </p>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[rgba(242,242,245,0.88)]">
                      {chunk.text}
                    </p>
                  </article>
                ))
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 border-t border-[rgba(242,242,245,0.1)] bg-[rgba(7,5,12,0.65)] px-4 py-3 sm:justify-between sm:px-5">
              <button
                type="button"
                disabled={currentPage <= (browsingDoc.minPage ?? 1)}
                onClick={() => jumpToPage(currentPage - 1)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[rgba(242,242,245,0.14)] px-3 py-1.5 text-xs font-medium text-[#F2F2F5] hover:bg-white/10 disabled:opacity-35"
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
                <label htmlFor="jump-page-input" className="text-[rgba(242,242,245,0.56)]">
                  Go to page
                </label>
                <input
                  id="jump-page-input"
                  type="number"
                  min={browsingDoc.minPage ?? 1}
                  max={browsingDoc.maxPage ?? 1}
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  className="w-20 rounded-lg border border-[rgba(242,242,245,0.14)] bg-[rgba(7,5,12,0.6)] px-2.5 py-1.5 text-center font-mono text-xs text-[#F2F2F5] tabular-nums focus:border-[rgba(201,184,255,0.4)] focus:outline-none"
                />
                <button
                  type="submit"
                  className="min-h-[34px] rounded-lg bg-[#F2F2F5] px-3 py-1 text-xs font-medium text-[#07050C] hover:opacity-90"
                >
                  Go
                </button>
              </form>

              <button
                type="button"
                disabled={currentPage >= (browsingDoc.maxPage ?? 1)}
                onClick={() => jumpToPage(currentPage + 1)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[rgba(242,242,245,0.14)] px-3 py-1.5 text-xs font-medium text-[#F2F2F5] hover:bg-white/10 disabled:opacity-35"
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
