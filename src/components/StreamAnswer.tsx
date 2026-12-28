import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import type { SourcePassage } from '../types/medichat';

type BlockNode =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'blockquote'; text: string }
  | { type: 'hr' }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'code'; lang: string; lines: string[] };

const INLINE_TOKEN_REGEX = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`|\[\d+\])/g;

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

    // Horizontal rule
    if (/^\s*([-*_]){3,}\s*$/.test(line)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // Heading (#, ##, ###, ...)
    if (/^\s*#{1,6}\s+/.test(line)) {
      blocks.push({ type: 'heading', text: line.replace(/^\s*#{1,6}\s+/, '').trim() });
      i++;
      continue;
    }

    // Blockquote
    if (/^\s*>\s?/.test(line)) {
      const qLines: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        qLines.push(lines[i].replace(/^\s*>\s?/, '').trim());
        i++;
      }
      if (qLines.join(' ').trim()) {
        blocks.push({ type: 'blockquote', text: qLines.join(' ').trim() });
      }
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

    // Paragraph (collapse contiguous non-empty, non-special lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].startsWith('```') &&
      !/^\s*([-*_]){3,}\s*$/.test(lines[i]) &&
      !/^\s*#{1,6}\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*[-*•]\s+/.test(lines[i]) &&
      !/^\s*\d+[.)]\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

function stripMarkdownForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[\d+\]/g, '')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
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
  // Split inline formatting: **bold**, *italic*, `code`, [1] citations
  const inlineRegex = new RegExp(INLINE_TOKEN_REGEX.source, 'g');
  let last = 0;
  let m: RegExpExecArray | null;

  const emitWords = (
    segment: string,
    style: 'plain' | 'bold' | 'italic' | 'code',
    prefix: string
  ) => {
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
      } else if (style === 'italic') {
        nodes.push(
          <span key={`${prefix}-${ti}-${meta.index}`} className={cls}>
            <em>{tok}</em>{' '}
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
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      emitWords(raw.slice(1, -1), 'italic', `i-${m.index}`);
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
  followUps?: string[];
  stoppedInitially?: boolean;
  onStreamProgress?: () => void;
  onStreamComplete: (stopped: boolean) => void;
  onCopy: (text: string) => void;
  onRetry?: () => void;
  onInspectPage?: (source: string, page: number) => void;
  onSelectFollowUp?: (prompt: string) => void;
  headerNote?: string;
}

export function StreamAnswer({
  text,
  shouldStream,
  stopSignal,
  thoughtSteps,
  thoughtDurationMs,
  sources = [],
  followUps = [],
  stoppedInitially = false,
  onStreamProgress,
  onStreamComplete,
  onCopy,
  onRetry,
  onInspectPage,
  onSelectFollowUp,
  headerNote,
}: StreamAnswerProps) {
  const blocks = useMemo(() => parseMarkdownBlocks(text), [text]);

  // Pre-compute deterministic total token sequence (word = 16–46ms, code line = 70ms)
  const tokenSchedule = useMemo(() => {
    const delays: number[] = [];
    for (const block of blocks) {
      if (block.type === 'hr') continue;
      if (block.type === 'code') {
        for (let i = 0; i < block.lines.length; i++) {
          delays.push(70);
        }
      } else {
        const listTexts =
          block.type === 'paragraph' || block.type === 'heading' || block.type === 'blockquote'
            ? [block.text]
            : block.items;
        for (const str of listTexts) {
          const inlineRegex = new RegExp(INLINE_TOKEN_REGEX.source, 'g');
          let last = 0;
          let m: RegExpExecArray | null;
          const countPlain = (seg: string) => {
            for (const t of seg.split(/(\s+)/)) {
              if (t && !/^\s+$/.test(t)) {
                delays.push(16 + ((delays.length * 13) % 31));
              }
            }
          };
          while ((m = inlineRegex.exec(str)) !== null) {
            if (m.index > last) countPlain(str.slice(last, m.index));
            const raw = m[0];
            if (raw.startsWith('**') && raw.endsWith('**')) {
              countPlain(raw.slice(2, -2));
            } else if (raw.startsWith('*') && raw.endsWith('*')) {
              countPlain(raw.slice(1, -1));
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
  const canSpeak =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [visibleCount, setVisibleCount] = useState<number>(() =>
    shouldStream && !reducedMotion ? 0 : totalTokens
  );
  const [done, setDone] = useState<boolean>(() => !shouldStream || reducedMotion);
  const [stopped, setStopped] = useState<boolean>(stoppedInitially);
  const [copiedAnswer, setCopiedAnswer] = useState(false);
  const [speaking, setSpeaking] = useState(false);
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

  const maxSourceScore = useMemo(() => {
    return Math.max(0.01, ...uniqueSources.map((s) => s.score || 0));
  }, [uniqueSources]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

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

  const handleToggleSpeech = () => {
    if (!canSpeak) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const cleaned = stripMarkdownForSpeech(text);
    if (!cleaned) return;
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.rate = 1;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleCiteClick = (n: number) => {
    const idx = n - 1;
    if (idx >= 0 && idx < uniqueSources.length) {
      setActiveSourceIdx((prev) => (prev === idx ? null : idx));
    }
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
          if (block.type === 'hr') {
            return visibleCount > cursor || done ? <hr key={bi} /> : null;
          }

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

          if (block.type === 'heading') {
            return (
              <h3 key={bi} className="stream-block">
                {buildInlineStreamTokens(block.text, nextIndex, visibleCount, handleCiteClick)}
              </h3>
            );
          }

          if (block.type === 'blockquote') {
            return (
              <blockquote key={bi} className="stream-block">
                {buildInlineStreamTokens(block.text, nextIndex, visibleCount, handleCiteClick)}
              </blockquote>
            );
          }

          if (block.type === 'ul') {
            return (
              <ul key={bi} className="stream-block">
                {block.items.map((item, ii) => (
                  <li key={ii} className="stream-block">
                    {buildInlineStreamTokens(item, nextIndex, visibleCount, handleCiteClick)}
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
                    {buildInlineStreamTokens(item, nextIndex, visibleCount, handleCiteClick)}
                  </li>
                ))}
              </ol>
            );
          }

          return (
            <p key={bi} className="stream-block">
              {buildInlineStreamTokens(block.text, nextIndex, visibleCount, handleCiteClick)}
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
                <div className="msg-enter glass-surface mt-2.5 overflow-hidden break-words rounded-2xl p-4 text-xs leading-relaxed text-[rgba(242,242,245,0.84)]">
                  <div className="flex flex-col gap-2 border-b border-[rgba(242,242,245,0.1)] pb-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[rgba(201,184,255,0.18)] font-mono text-[10px] font-semibold text-[#C9B8FF]">
                        {activeSourceIdx + 1}
                      </span>
                      <span className="break-words font-medium text-[#F2F2F5]">
                        {uniqueSources[activeSourceIdx].source}
                      </span>
                      {typeof uniqueSources[activeSourceIdx].page === 'number' && (
                        <span className="rounded-md border border-[rgba(242,242,245,0.12)] bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-[#C9B8FF] tabular-nums">
                          Page {uniqueSources[activeSourceIdx].page! + 1}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#C9B8FF] to-[#FF6FA0] transition-all duration-300"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(
                                  18,
                                  Math.round(
                                    (uniqueSources[activeSourceIdx].score / maxSourceScore) * 100
                                  )
                                )
                              )}%`,
                            }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-[rgba(242,242,245,0.56)] tabular-nums">
                          {uniqueSources[activeSourceIdx].score.toFixed(2)}
                        </span>
                      </div>
                      {onInspectPage && typeof uniqueSources[activeSourceIdx].page === 'number' && (
                        <button
                          type="button"
                          onClick={() =>
                            onInspectPage(
                              uniqueSources[activeSourceIdx].source,
                              uniqueSources[activeSourceIdx].page! + 1
                            )
                          }
                          className="inline-flex items-center gap-1 font-medium text-[#C9B8FF] transition-colors hover:text-[#F2F2F5]"
                        >
                          Open page
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-2.5 whitespace-pre-line text-[rgba(242,242,245,0.84)]">
                    {uniqueSources[activeSourceIdx].excerpt}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Actions: Copy, Read aloud, Try again */}
          <div className="flex flex-wrap items-center gap-1 pt-0.5 text-xs text-[rgba(242,242,245,0.56)]">
            <button
              type="button"
              onClick={handleCopyFull}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition-colors hover:bg-white/8 hover:text-[#F2F2F5]"
            >
              {copiedAnswer ? <Check className="h-3.5 w-3.5 text-[#C9B8FF]" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedAnswer ? 'Copied' : 'Copy'}
            </button>
            {canSpeak && (
              <button
                type="button"
                onClick={handleToggleSpeech}
                aria-pressed={speaking}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition-colors hover:bg-white/8 hover:text-[#F2F2F5] ${
                  speaking ? 'text-[#C9B8FF]' : ''
                }`}
              >
                {speaking ? (
                  <Square className="h-3 w-3 fill-current" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" />
                )}
                {speaking ? 'Stop audio' : 'Read aloud'}
              </button>
            )}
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

          {/* Clickable follow-up suggestions */}
          {followUps.length > 0 && onSelectFollowUp && (
            <div className="pt-2">
              <p className="mb-2 text-[11px] font-medium text-[rgba(242,242,245,0.44)]">
                Explore next
              </p>
              <div className="flex flex-wrap gap-2">
                {followUps.map((fq, i) => (
                  <button
                    key={`${fq}-${i}`}
                    type="button"
                    onClick={() => onSelectFollowUp(fq)}
                    style={{ animationDelay: `${i * 55}ms` }}
                    className="followup-chip stagger-item inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-left text-[12px] text-[rgba(242,242,245,0.8)]"
                  >
                    <span>{fq}</span>
                    <ArrowUpRight className="h-3 w-3 shrink-0 text-[#C9B8FF]" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
