import type {
  CorpusSearchHit,
  DocumentPageChunk,
  HealthStatus,
  KnowledgeBaseStats,
  SourcePassage,
} from '../types/medichat';
import { clientIndex, toSourcePassages } from './localRag';

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '';
const API_BASE =
  RAW_API_BASE && /^https?:\/\//i.test(RAW_API_BASE)
    ? RAW_API_BASE.replace(/\/+$/, '')
    : '';

function buildApiUrl(apiPath: string): string {
  return API_BASE ? `${API_BASE}${apiPath.replace(/^\./, '')}` : apiPath;
}

function isKnownStaticHost(): boolean {
  if (API_BASE) return false;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host.endsWith('.github.io');
}

let runtimeMode: 'unknown' | 'server' | 'static' = isKnownStaticHost() ? 'static' : 'unknown';

export function getRuntimeMode(): 'unknown' | 'server' | 'static' {
  return runtimeMode;
}

async function fetchJsonIfOk<T>(url: string, init?: RequestInit): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchHealthAndStats(): Promise<{
  health: HealthStatus;
  stats: KnowledgeBaseStats;
  mode: 'server' | 'static';
}> {
  if (runtimeMode !== 'static') {
    const [health, stats] = await Promise.all([
      fetchJsonIfOk<HealthStatus>(buildApiUrl('./api/health')),
      fetchJsonIfOk<KnowledgeBaseStats>(buildApiUrl('./api/stats')),
    ]);
    if (health && stats) {
      runtimeMode = 'server';
      return { health, stats, mode: 'server' };
    }
  }

  runtimeMode = 'static';
  await clientIndex.ensureLoaded();
  return {
    health: clientIndex.getHealth(),
    stats: clientIndex.getStats(),
    mode: 'static',
  };
}

export async function searchCorpus(
  query: string,
  topK: number
): Promise<{ passages: CorpusSearchHit[]; latencyMs: number }> {
  const start = performance.now();
  if (runtimeMode !== 'static') {
    const data = await fetchJsonIfOk<{ passages?: CorpusSearchHit[]; latencyMs?: number }>(
      buildApiUrl(`./api/search?q=${encodeURIComponent(query)}&k=${Math.max(1, Math.min(10, topK))}`)
    );
    if (data && Array.isArray(data.passages)) {
      return {
        passages: data.passages,
        latencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : Math.round(performance.now() - start),
      };
    }
    runtimeMode = 'static';
  }

  await clientIndex.ensureLoaded();
  const passages = clientIndex.search(query, Math.max(1, Math.min(10, topK)));
  return {
    passages,
    latencyMs: Math.max(1, Math.round(performance.now() - start)),
  };
}

export async function fetchDocumentPage(
  source: string,
  page: number
): Promise<DocumentPageChunk[]> {
  if (runtimeMode !== 'static') {
    const data = await fetchJsonIfOk<{ chunks?: DocumentPageChunk[] }>(
      buildApiUrl(`./api/document/pages?source=${encodeURIComponent(source)}&page=${page}`)
    );
    if (data && Array.isArray(data.chunks)) {
      return data.chunks;
    }
    runtimeMode = 'static';
  }

  await clientIndex.ensureLoaded();
  return clientIndex.getPageChunks(source, page);
}

export interface ChatApiResult {
  ok: true;
  result: string;
  latencyMs: number;
  provider: string;
  sourceDocuments: SourcePassage[];
  followUps?: string[];
}

export interface ChatApiKeyMissing {
  ok: false;
  code: 'LLM_KEY_MISSING' | 'STATIC_HOSTING';
  error: string;
  sourceDocuments: SourcePassage[];
}

export interface ChatApiFailure {
  ok: false;
  code: 'ERROR';
  error: string;
}

export async function sendChatQuery(
  prompt: string,
  topK: number,
  preferredProvider: 'auto' | 'gemini' | 'groq' | 'grok' = 'auto'
): Promise<ChatApiResult | ChatApiKeyMissing | ChatApiFailure> {
  if (runtimeMode !== 'static') {
    try {
      const response = await fetch(buildApiUrl('./api/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, topK, preferredProvider }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await response.json()) as {
          result?: string;
          latencyMs?: number;
          provider?: string;
          sourceDocuments?: SourcePassage[];
          followUps?: string[];
          code?: string;
          error?: string;
        };

        if (response.ok && data.result) {
          return {
            ok: true,
            result: data.result,
            latencyMs: data.latencyMs ?? 0,
            provider: data.provider ?? 'MediChat',
            sourceDocuments: data.sourceDocuments ?? [],
            followUps: data.followUps ?? [],
          };
        }

        if (data.code === 'LLM_KEY_MISSING') {
          return {
            ok: false,
            code: 'LLM_KEY_MISSING',
            error: data.error || 'No LLM API key configured.',
            sourceDocuments: data.sourceDocuments ?? [],
          };
        }

        return {
          ok: false,
          code: 'ERROR',
          error: data.error || `Request failed with status ${response.status}`,
        };
      }
      // Static hosts return HTML 404/405 for POST /api/chat
      runtimeMode = 'static';
    } catch {
      runtimeMode = 'static';
    }
  }

  await clientIndex.ensureLoaded();
  const hits = clientIndex.search(prompt, Math.max(1, Math.min(6, topK)));
  return {
    ok: false,
    code: 'STATIC_HOSTING',
    error:
      'Running in static GitHub Pages mode (no backend server). Showing the real matching medical passages retrieved directly in your browser. Deploy the Node/Express backend with GEMINI_API_KEY, GROQ_API_KEY, or XAI_API_KEY for live synthesized AI answers.',
    sourceDocuments: toSourcePassages(hits),
  };
}
