import type {
  CorpusSearchHit,
  DocumentPageChunk,
  DocumentSummary,
  HealthStatus,
  KnowledgeBaseStats,
  SourcePassage,
} from '../types/medichat';

interface RawChunk {
  id: number;
  text: string;
  source: string;
  page: number | null;
}

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'do', 'does', 'for',
  'from', 'has', 'have', 'he', 'her', 'here', 'his', 'how', 'i', 'if', 'in',
  'into', 'is', 'it', 'its', 'me', 'my', 'no', 'not', 'of', 'on', 'or', 'our',
  'she', 'so', 'some', 'such', 'that', 'the', 'their', 'them', 'then', 'there',
  'these', 'they', 'this', 'to', 'up', 'was', 'we', 'were', 'what', 'when',
  'where', 'which', 'who', 'why', 'will', 'with', 'would', 'you', 'your',
  'about', 'tell', 'explain', 'please', 'give', 'more', 'info', 'information',
  'key', 'concept', 'concepts', 'main', 'available', 'document', 'documents',
  'say', 'says', 'find', 'reference', 'references', 'related', 'overview',
  'summary', 'summarize', 'describe', 'list', 'define', 'definition', 'question',
]);

function normalizeToken(token: string): string {
  let t = token.toLowerCase();
  if (t.length > 4 && t.endsWith('ies')) {
    t = t.slice(0, -3) + 'y';
  } else if (t.length > 4 && t.endsWith('es')) {
    t = t.slice(0, -2);
  } else if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss')) {
    t = t.slice(0, -1);
  }
  return t;
}

function tokenize(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z0-9]{2,}/g);
  if (!matches) return [];
  const tokens: string[] = [];
  for (const raw of matches) {
    if (STOPWORDS.has(raw)) continue;
    tokens.push(normalizeToken(raw));
  }
  return tokens;
}

function getBaseName(filePath: string): string {
  const parts = filePath.split(/[\\/]/);
  return parts[parts.length - 1] || 'Unknown source';
}

class ClientBM25Index {
  private chunks: RawChunk[] = [];
  private docLengths: number[] = [];
  private avgDocLength = 1;
  private invertedIndex = new Map<string, Array<{ docIndex: number; tf: number }>>();
  private idf = new Map<string, number>();
  private docSummaries: DocumentSummary[] = [];
  private totalUniquePages = 0;
  private payloadBytes = 0;
  private loaded = false;

  private loadPromise: Promise<void> | null = null;

  async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    if (this.loadPromise) return this.loadPromise;

    this.loadPromise = (async () => {
      const response = await fetch('./data/knowledge_base.json');
      if (!response.ok) {
        throw new Error(`Failed to load static knowledge base (${response.status})`);
      }
      const rawText = await response.text();
      this.payloadBytes = new Blob([rawText]).size;
      this.chunks = JSON.parse(rawText) as RawChunk[];
      this.buildIndex();
      this.buildSummaries();
      this.loaded = true;
    })().catch((err) => {
      this.loadPromise = null;
      throw err;
    });

    return this.loadPromise;
  }

  private buildIndex(): void {
    const N = this.chunks.length;
    if (N === 0) return;
    let totalLen = 0;
    this.docLengths = new Array(N);
    this.invertedIndex.clear();
    this.idf.clear();

    for (let i = 0; i < N; i++) {
      const tokens = tokenize(this.chunks[i].text);
      this.docLengths[i] = tokens.length;
      totalLen += tokens.length;

      const counts = new Map<string, number>();
      for (const token of tokens) {
        counts.set(token, (counts.get(token) ?? 0) + 1);
      }

      for (const [term, tf] of counts.entries()) {
        let postings = this.invertedIndex.get(term);
        if (!postings) {
          postings = [];
          this.invertedIndex.set(term, postings);
        }
        postings.push({ docIndex: i, tf });
      }
    }

    this.avgDocLength = totalLen / N || 1;
    for (const [term, postings] of this.invertedIndex.entries()) {
      const df = postings.length;
      this.idf.set(term, Math.log(1 + (N - df + 0.5) / (df + 0.5)));
    }
  }

  private buildSummaries(): void {
    const grouped = new Map<
      string,
      {
        originalPath: string;
        chunkCount: number;
        pages: Set<number>;
        minPage: number;
        maxPage: number;
        totalChars: number;
      }
    >();

    for (const chunk of this.chunks) {
      const originalPath = chunk.source || 'Unknown source';
      const name = getBaseName(originalPath);
      let entry = grouped.get(name);
      if (!entry) {
        entry = {
          originalPath,
          chunkCount: 0,
          pages: new Set<number>(),
          minPage: Infinity,
          maxPage: -Infinity,
          totalChars: 0,
        };
        grouped.set(name, entry);
      }
      entry.chunkCount += 1;
      entry.totalChars += chunk.text.length;
      if (typeof chunk.page === 'number') {
        entry.pages.add(chunk.page);
        if (chunk.page < entry.minPage) entry.minPage = chunk.page;
        if (chunk.page > entry.maxPage) entry.maxPage = chunk.page;
      }
    }

    let pagesTotal = 0;
    this.docSummaries = Array.from(grouped.entries()).map(([name, info]) => {
      pagesTotal += info.pages.size;
      return {
        name,
        originalPath: info.originalPath,
        fileType: 'PDF',
        status: 'Indexed',
        chunkCount: info.chunkCount,
        pageCount: info.pages.size,
        minPage: Number.isFinite(info.minPage) ? info.minPage + 1 : null,
        maxPage: Number.isFinite(info.maxPage) ? info.maxPage + 1 : null,
        avgChunkChars: info.chunkCount > 0 ? Math.round(info.totalChars / info.chunkCount) : 0,
      };
    });
    this.totalUniquePages = pagesTotal;
  }

  getHealth(): HealthStatus {
    return {
      status: this.chunks.length > 0 ? 'ok' : 'degraded',
      chunksLoaded: this.chunks.length,
      documentsLoaded: this.docSummaries.length,
      vectorDbStatus: this.chunks.length > 0 ? 'Active' : 'Unavailable',
      activeProvider: 'Static Hosting (GitHub Pages)',
      activeModel: 'Retrieval-Only Mode',
      temperature: 0.0,
      embeddingModel: 'all-MiniLM-L6-v2',
      llmConfigured: false,
      providers: {
        groqConfigured: false,
        geminiConfigured: false,
        grokConfigured: false,
        huggingFaceConfigured: false,
      },
    };
  }

  getStats(): KnowledgeBaseStats {
    return {
      totalDocuments: this.docSummaries.length,
      totalChunks: this.chunks.length,
      totalPages: this.totalUniquePages,
      embeddingModel: 'all-MiniLM-L6-v2',
      retrieverEngine: 'In-Browser BM25 Index',
      vectorDbStatus: this.chunks.length > 0 ? 'Active' : 'Unavailable',
      lastUpdated: null,
      indexSizeBytes: this.payloadBytes,
      chunkSizeConfig: 500,
      chunkOverlapConfig: 50,
      documents: this.docSummaries,
    };
  }

  search(query: string, k = 3): CorpusSearchHit[] {
    if (this.chunks.length === 0) return [];
    const queryTokens = Array.from(new Set(tokenize(query)));
    if (queryTokens.length === 0) return [];

    const k1 = 1.5;
    const b = 0.75;
    const scores = new Map<number, number>();

    for (const term of queryTokens) {
      const postings = this.invertedIndex.get(term);
      const idfVal = this.idf.get(term);
      if (!postings || idfVal === undefined) continue;

      for (const { docIndex, tf } of postings) {
        const dl = this.docLengths[docIndex];
        const denom = tf + k1 * (1 - b + b * (dl / this.avgDocLength));
        scores.set(docIndex, (scores.get(docIndex) ?? 0) + idfVal * ((tf * (k1 + 1)) / denom));
      }
    }

    const cleanPhrase = query.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim();
    if (cleanPhrase.length >= 5) {
      for (const [docIndex, score] of scores.entries()) {
        if (this.chunks[docIndex].text.toLowerCase().includes(cleanPhrase)) {
          scores.set(docIndex, score + 3.0);
        }
      }
    }

    return Array.from(scores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, k)
      .map(([docIndex, score]) => {
        const c = this.chunks[docIndex];
        return {
          id: c.id,
          source: getBaseName(c.source || 'Unknown source'),
          page: c.page,
          text: c.text,
          score: Number(score.toFixed(2)),
        };
      });
  }

  getPageChunks(sourceName: string, pageNumber: number): DocumentPageChunk[] {
    const target = Math.max(1, Math.floor(pageNumber)) - 1;
    return this.chunks
      .filter((c) => getBaseName(c.source || 'Unknown source') === sourceName && c.page === target)
      .map((c) => ({
        id: c.id,
        source: getBaseName(c.source || 'Unknown source'),
        page: c.page,
        text: c.text,
      }));
  }
}

export const clientIndex = new ClientBM25Index();

export function toSourcePassages(hits: CorpusSearchHit[]): SourcePassage[] {
  return hits.map((h) => ({
    id: h.id,
    source: h.source,
    page: h.page,
    excerpt: h.text,
    score: h.score,
  }));
}
