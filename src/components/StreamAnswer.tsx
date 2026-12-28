import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Copy, ExternalLink, RotateCcw } from 'lucide-react';
import type { SourcePassage } from '../types/medichat';

type BlockNode =
  | { type: 'paragraph'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'code'; lang: string; lines: string[] };

const SQL_KEYWORDS =
  /\b(SELECT|FROM|WHERE|JOIN|LEFT|RIGHT|INNER|OUTER|ON|GROUP|BY|ORDER|HAVING|LIMIT|OFFSET|AS|AND|OR|NOT|IN|IS|NULL|COUNT|SUM|AVG|MAX|MIN|DISTINCT|CASE|WHEN|THEN|ELSE|END|UNION|ALL|WITH|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|DATE|DESC|ASC)\b/gi;

function parseMarkdownBlocks(raw: string): BlockNode[] {
  const blocks: BlockNode[] = [];
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    const fenceMatch = line.match(/^```([\w-]*)\s*$/);
    if (fenceMatch) {
      const lang = (fenceMatch[1] || 'text').toLowerCase();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lang, lines: codeLines.length ? codeLines : [''] });
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    // Bullet list
    if (/^\s*[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*•]\s+/, '').trim());
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Numbered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '').trim());
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (collapse contiguous non-empty, non-list, non-fence lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].startsWith('```') &&
      !/^\s*[-*•]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i].replace(/^#{1,6}\s+/, '').trim());
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

function renderSqlHighlightedLine(line: string): React.ReactNode {
  if (line.trim().startsWith('--')) {
    return <span className="sql-cmt">{line}</span>;
  }

  const parts: React.ReactNode[] = [];
  const tokenRegex = /('(?:''|[^'])*'|\b\d+(?:\.\d+)?\b|--.*$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const pushKeywords = (segment: string, keyPrefix: string) => {
    let kwLast = 0;
    let kwMatch: RegExpExecArray | null;
    SQL_KEYWORDS.lastIndex = 0;
    while ((kwMatch = SQL_KEYWORDS.exec(segment)) !== null) {
      if (kwMatch.index > kwLast) {
        parts.push(segment.slice(kwLast, kwMatch.index));
      }
      parts.push(
        <span key={`${keyPrefix}-${kwMatch.index}`} className="sql-kw">
          {kwMatch[0]}
        </span>
      );
      kwLast = kwMatch.index + kwMatch[0].length;
    }
    if (kwLast < segment.length) {
      parts.push(segment.slice(kwLast));
    }
  };

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      pushKeywords(line.slice(lastIndex, match.index), `kw-${lastIndex}`);
    }
    const token = match[0];
    if (token.startsWith('--')) {
      parts.push(
        <span key={`c-${match.index}`} className="sql-cmt">
          {token}
        </span>
      );
    } else if (token.startsWith("'")) {
      parts.push(
        <span key={`s-${match.index}`} className="sql-str">
          {token}
        </span>
      );
    } else {
      parts.push(
        <span key={`n-${match.index}`} className="sql-num">
          {token}
        </span>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    pushKeywords(line.slice(lastIndex), `kw-end-${lastIndex}`);
  }

  return parts.length > 0 ? parts : ' ';
}

interface StreamTokenMeta {
  index: number;
  kind: 'word' | 'code';
}

function buildInlineStreamTokens(
  text: string,
  nextIndex: () => StreamTokenMeta,
  visibleCount: number,
  onCiteClick?: (num: number) => void
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Split inline formatting: **bold**, `code`, [1] citations
  const inlineRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[\d+\])/g;
  let last = 0;
  let m: RegExpExecArray | null;

  const emitWords = (segment: string, style: 'plain' | 'bold' | 'code', prefix: string) => {
    const tokens = segment.split(/(\s+)/);
    tokens.forEach((tok, ti) => {
      if (!tok) return;
      if (/^\s+$/.test(tok)) {
        return;
      }
      const meta = nextIndex();
      const isOn = meta.index < visibleCount;
      const cls = `stream-word${isOn ? ' on' : ''}`;
      if (style === 'bold') {
        nodes.push(
          <span key={`${prefix}-${ti}-${meta.index}`} className={cls}>
            <strong className="font-semibold text-[#F2F2F5]">{tok}</strong>{' '}
          </span>
        );
      } else if (style === 'code') {
        nodes.push(
          <span key={`${prefix}-${ti}-${meta.index}`} className={cls}>
            <code className="inline-code">{tok}</code>{' '}
          </span>
        );
      } else {
        nodes.push(
          <span key={`${prefix}-${ti}-${meta.index}`} className={cls}>
            {tok}{' '}
          </span>
        );
      }
    });
  };

  while ((m = inlineRegex.exec(text)) !== null) {
    if (m.index > last) {
      emitWords(text.slice(last, m.index), 'plain', `p-${last}`);
    }
    const raw = m[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      emitWords(raw.slice(2, -2), 'bold', `b-${m.index}`);
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      emitWords(raw.slice(1, -1), 'code', `c-${m.index}`);
    } else {
      const citeNum = Number(raw.slice(1, -1));
      const meta = nextIndex();
      const isOn = meta.index < visibleCount;
      nodes.push(
        <span key={`cite-${m.index}-${meta.index}`} className={`stream-word${isOn ? ' on' : ''}`}>
          <button
            type="button"
            onClick={() => onCiteClick?.(citeNum)}
            aria-label={`View source ${citeNum}`}
            className="cite-chip"
          >
            {citeNum}
          </button>
        </span>
      );
    }
    last = m.index + raw.length;
  }

  if (last < text.length) {
    emitWords(text.slice(last), 'plain', `tail-${last}`);
  }

  return nodes;
}

function CodeBlock({
  lang,
  lines,
  indices,
  visibleCount,
  onCopy,
}: {
  lang: string;
  lines: string[];
  indices: number[];
  visibleCount: number;
  onCopy: (text: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const fullCode = lines.join('\n');

  function handleCopyCode() {
    onCopy(fullCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="stream-block my-3 overflow-hidden rounded-2xl border border-[rgba(242,242,245,0.12)] bg-[#0E0B16]/90">
      <div className="flex items-center justify-between border-b border-[rgba(242,242,245,0.1)] px-4 py-2 text-xs text-[rgba(242,242,245,0.64)]">
        <span className="font-mono">{lang || 'code'}</span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium text-[rgba(242,242,245,0.72)] transition-colors hover:bg-white/10 hover:text-[#F2F2F5]"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#C9B8FF]" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="quiet-scroll overflow-x-auto px-4 py-3.5 font-mono text-[13px] leading-relaxed text-[#F2F2F5]">
        <code>
          {lines.map((line, i) => {
            const isOn = indices[i] < visibleCount;
            return (
              <span key={i} className={`stream-code-line${isOn ? ' on' : ''}`}>
                {lang === 'sql' ? renderSqlHighlightedLine(line) : line || ' '}
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
}

interface StreamAnswerProps {
  text: string;
  shouldStream: boolean;
  stopSignal: number;
  thoughtSteps?: string[];
  thoughtDurationMs?: number;
  sources?: SourcePassage[];
  stoppedInitially?: boolean;
  onStreamProgress?: () => void;
  onStreamComplete: (stopped: boolean) => void;
  onCopy: (text: string) => void;
  onRetry?: () => void;
  onInspectPage?: (source: string, page: number) => void;
  headerNote?: string;
}

export function StreamAnswer({
  text,
  shouldStream,
  stopSignal,
  thoughtSteps,
  thoughtDurationMs,
  sources = [],
  stoppedInitially = false,
  onStreamProgress,
  onStreamComplete,
  onCopy,
  onRetry,
  onInspectPage,
  headerNote,
}: StreamAnswerProps) {
  const blocks = useMemo(() => parseMarkdownBlocks(text), [text]);

  // Pre-compute deterministic total token sequence (word = 16–46ms, code line = 70ms)
  const tokenSchedule = useMemo(() => {
    const delays: number[] = [];
    for (const block of blocks) {
      if (block.type === 'code') {
        for (let i = 0; i < block.lines.length; i++) {
          delays.push(70);
        }
      } else {
        const listTexts =
          block.type === 'paragraph' ? [block.text] : block.items;
        for (const str of listTexts) {
          const inlineRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[\d+\])/g;
          let last = 0;
          let m: RegExpExecArray | null;
          const countPlain = (seg: string) => {
            for (const t of seg.split(/(\s+)/)) {
              if (t && !/^\s+$/.test(t)) {
                // Deterministic variation between 16 and 46ms (no random latency theater)
                delays.push(16 + ((delays.length * 13) % 31));
              }
            }
          };
          while ((m = inlineRegex.exec(str)) !== null) {
            if (m.index > last) countPlain(str.slice(last, m.index));
            const raw = m[0];
            if (raw.startsWith('**') && raw.endsWith('**')) {
              countPlain(raw.slice(2, -2));
            } else if (raw.startsWith('`') && raw.endsWith('`')) {
              countPlain(raw.slice(1, -1));
            } else {
              delays.push(28);
            }
            last = m.index + raw.length;
          }
          if (last < str.length) countPlain(str.slice(last));
        }
      }
    }
    return delays;
  }, [blocks]);

  const totalTokens = tokenSchedule.length;
  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const [visibleCount, setVisibleCount] = useState<number>(() =>
    shouldStream && !reducedMotion ? 0 : totalTokens
  );
  const [done, setDone] = useState<boolean>(() => !shouldStream || reducedMotion);
  const [stopped, setStopped] = useState<boolean>(stoppedInitially);
  const [copiedAnswer, setCopiedAnswer] = useState(false);
  const [activeSourceIdx, setActiveSourceIdx] = useState<number | null>(null);
  const completedRef = useRef(!shouldStream || reducedMotion);
  const stopSignalRef = useRef(stopSignal);
  const timerRef = useRef<number | null>(null);
  const onProgressRef = useRef(onStreamProgress);
  const onCompleteRef = useRef(onStreamComplete);
  onProgressRef.current = onStreamProgress;
  onCompleteRef.current = onStreamComplete;

  // Deduplicate source pills
  const uniqueSources = useMemo(() => {
    const seen = new Set<string>();
    const list: SourcePassage[] = [];
    for (const s of sources) {
      const k = `${s.source}::${s.page ?? 'na'}`;
      if (seen.has(k)) continue;
      seen.add(k);
      list.push(s);
    }
    return list;
  }, [sources]);

  useEffect(() => {
    if (!shouldStream || reducedMotion || completedRef.current) return;

    let current = 0;
    const step = () => {
      if (completedRef.current) return;
      current += 1;
      setVisibleCount(current);
      onProgressRef.current?.();

      if (current >= totalTokens) {
        completedRef.current = true;
        setDone(true);
        onCompleteRef.current(false);
        return;
      }

      const delay = tokenSchedule[current - 1] ?? 26;
      timerRef.current = window.setTimeout(step, delay);
    };

    timerRef.current = window.setTimeout(step, 16);
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [shouldStream, reducedMotion, totalTokens, tokenSchedule]);

  // Cancel immediately when Stop is clicked
  useEffect(() => {
    if (stopSignal !== stopSignalRef.current) {
      stopSignalRef.current = stopSignal;
      if (!completedRef.current) {
        completedRef.current = true;
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        setStopped(true);
        setDone(true);
        onCompleteRef.current(true);
      }
    }
  }, [stopSignal]);

  // Render token cursor cleanly
  let cursor = 0;
  const nextIndex = (): StreamTokenMeta => ({ index: cursor++, kind: 'word' });

  const durationSeconds =
    thoughtDurationMs !== undefined
      ? Math.max(0.1, thoughtDurationMs / 1000).toFixed(thoughtDurationMs < 1000 ? 1 : 0)
      : '1';

  const handleCopyFull = () => {
    onCopy(text);
    setCopiedAnswer(true);
    window.setTimeout(() => setCopiedAnswer(false), 1800);
  };

  return (
    <div aria-busy={!done} className="w-full">
      {/* Screen-reader polite announcement once finished */}
      <div className="sr-only-field" aria-live="polite">
        {done ? (stopped ? 'Response stopped.' : 'Response completed.') : ''}
      </div>

      {/* Collapsible thinking disclosure */}
      {thoughtSteps && thoughtSteps.length > 0 && (
        <details className="thought-details mb-3 text-[13px] text-[rgba(242,242,245,0.64)]">
          <summary className="inline-flex items-center gap-1.5 rounded-lg py-1 font-medium transition-colors hover:text-[#F2F2F5]">
            <ChevronRight className="thought-chevron h-3.5 w-3.5" />
            <span>Thought for {durationSeconds} s</span>
          </summary>
          <ol className="mt-2 space-y-1 border-l border-[rgba(242,242,245,0.14)] pl-4 text-xs text-[rgba(242,242,245,0.6)]">
            {thoughtSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </details>
      )}

      {headerNote && (
        <p className="mb-2.5 text-xs font-medium text-[#C9B8FF]">{headerNote}</p>
      )}

      <div className="answer-prose">
        {blocks.map((block, bi) => {
          if (block.type === 'code') {
            const indices = block.lines.map(() => cursor++);
            return (
              <CodeBlock
                key={bi}
                lang={block.lang}
                lines={block.lines}
                indices={indices}
                visibleCount={visibleCount}
                onCopy={onCopy}
              />
            );
          }

          if (block.type === 'ul') {
            return (
              <ul key={bi} className="stream-block">
                {block.items.map((item, ii) => (
                  <li key={ii} className="stream-block">
                    {buildInlineStreamTokens(item, nextIndex, visibleCount, (n) => {
                      const idx = n - 1;
                      if (idx >= 0 && idx < uniqueSources.length) {
                        setActiveSourceIdx((prev) => (prev === idx ? null : idx));
                      }
                    })}
                  </li>
                ))}
              </ul>
            );
          }

          if (block.type === 'ol') {
            return (
              <ol key={bi} className="stream-block">
                {block.items.map((item, ii) => (
                  <li key={ii} className="stream-block">
                    {buildInlineStreamTokens(item, nextIndex, visibleCount, (n) => {
                      const idx = n - 1;
                      if (idx >= 0 && idx < uniqueSources.length) {
                        setActiveSourceIdx((prev) => (prev === idx ? null : idx));
                      }
                    })}
                  </li>
                ))}
              </ol>
            );
          }

          return (
            <p key={bi} className="stream-block">
              {buildInlineStreamTokens(block.text, nextIndex, visibleCount, (n) => {
                const idx = n - 1;
                if (idx >= 0 && idx < uniqueSources.length) {
                  setActiveSourceIdx((prev) => (prev === idx ? null : idx));
                }
              })}
            </p>
          );
        })}
      </div>

      {stopped && (
        <p className="mt-2.5 text-sm italic text-[rgba(242,242,245,0.56)]">Stopped.</p>
      )}

      {/* Source chips row & actions fade in once finished */}
      {done && (
        <div className="msg-enter mt-4 space-y-3">
          {uniqueSources.length > 0 && (
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {uniqueSources.map((src, idx) => {
                  const isOpen = activeSourceIdx === idx;
                  const pageLabel = typeof src.page === 'number' ? `p. ${src.page + 1}` : 'p. n/a';
                  return (
                    <button
                      key={`${src.source}-${src.page ?? 'na'}-${idx}`}
                      type="button"
                      onClick={() => setActiveSourceIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className={`inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                        isOpen
                          ? 'border-[rgba(201,184,255,0.45)] bg-[rgba(201,184,255,0.14)] text-[#F2F2F5]'
                          : 'border-[rgba(242,242,245,0.12)] bg-[rgba(42,35,56,0.4)] text-[rgba(242,242,245,0.8)] hover:border-[rgba(201,184,255,0.3)] hover:text-[#F2F2F5]'
                      }`}
                    >
                      <span className="shrink-0 font-mono text-[10px] font-semibold text-[#C9B8FF] tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="min-w-0 max-w-[160px] truncate sm:max-w-[220px]">{src.source}</span>
                      <span className="shrink-0 font-mono text-[11px] text-[rgba(242,242,245,0.54)] tabular-nums">
                        {pageLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {activeSourceIdx !== null && uniqueSources[activeSourceIdx] && (
                <div className="glass-surface mt-2.5 overflow-hidden break-words rounded-2xl p-4 text-xs leading-relaxed text-[rgba(242,242,245,0.84)]">
                  <div className="flex flex-col gap-1.5 border-b border-[rgba(242,242,245,0.1)] pb-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
                    <span className="break-words font-medium text-[#F2F2F5]">
                      [{activeSourceIdx + 1}] {uniqueSources[activeSourceIdx].source}
                      {typeof uniqueSources[activeSourceIdx].page === 'number'
                        ? ` · Page ${uniqueSources[activeSourceIdx].page! + 1}`
                        : ''}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[11px] text-[rgba(242,242,245,0.52)] tabular-nums">
                        Score {uniqueSources[activeSourceIdx].score.toFixed(2)}
                      </span>
                      {onInspectPage && typeof uniqueSources[activeSourceIdx].page === 'number' && (
                        <button
                          type="button"
                          onClick={() =>
                            onInspectPage(
                              uniqueSources[activeSourceIdx].source,
                              uniqueSources[activeSourceIdx].page! + 1
                            )
                          }
                          className="inline-flex items-center gap-1 font-medium text-[#C9B8FF] hover:underline"
                        >
                          Open page
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-2.5 whitespace-pre-line">{uniqueSources[activeSourceIdx].excerpt}</p>
                </div>
              )}
            </div>
          )}

          {/* Copy and Try again actions */}
          <div className="flex items-center gap-1 pt-0.5 text-xs text-[rgba(242,242,245,0.56)]">
            <button
              type="button"
              onClick={handleCopyFull}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition-colors hover:bg-white/8 hover:text-[#F2F2F5]"
            >
              {copiedAnswer ? <Check className="h-3.5 w-3.5 text-[#C9B8FF]" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedAnswer ? 'Copied' : 'Copy'}
            </button>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition-colors hover:bg-white/8 hover:text-[#F2F2F5]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Try again
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
