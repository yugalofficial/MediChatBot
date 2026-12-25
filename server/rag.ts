import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

export interface KnowledgeChunk {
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

interface Posting {
  docIndex: number;
  tf: number;
}

export interface DocumentSummary {
  name: string;
  originalPath: string;
  fileType: string;
  status: 'Indexed' | 'Unindexed';
  chunkCount: number;
  pageCount: number;
  minPage: number | null;
  maxPage: number | null;
  avgChunkChars: number;
  note?: string;
}

export interface KnowledgeBaseStats {
  totalDocuments: number;
  totalChunks: number;
  totalPages: number;
  embeddingModel: string;
  retrieverEngine: string;
  vectorDbStatus: 'Active' | 'Unavailable';
  lastUpdated: string | null;
  indexSizeBytes: number;
  chunkSizeConfig: number;
  chunkOverlapConfig: number;
  documents: DocumentSummary[];
}

export interface HealthStatus {
  status: 'ok' | 'degraded';
  chunksLoaded: number;
  documentsLoaded: number;
  vectorDbStatus: 'Active' | 'Unavailable';
  activeProvider: string;
  activeModel: string;
  temperature: number;
  embeddingModel: string;
  llmConfigured: boolean;
  providers: {
    groqConfigured: boolean;
    geminiConfigured: boolean;
    huggingFaceConfigured: boolean;
  };
}

let lastUpdatedIso: string | null = null;
let indexSizeBytes = 0;

class BM25Index {
  private chunks: KnowledgeChunk[] = [];
  private docLengths: number[] = [];
  private avgDocLength = 1;
  private invertedIndex = new Map<string, Posting[]>();
  private idf = new Map<string, number>();
  private docSummaries: DocumentSummary[] = [];
  private totalUniquePages = 0;

  loadFromFile(filePath: string): void {
    const stat = fs.statSync(filePath);
    lastUpdatedIso = stat.mtime.toISOString();
    indexSizeBytes = stat.size;
    const raw = fs.readFileSync(filePath, 'utf-8');
    this.chunks = JSON.parse(raw) as KnowledgeChunk[];
    this.buildIndex();
    this.buildDocumentSummaries();
  }

  private buildDocumentSummaries(): void {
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
      const name = path.basename(originalPath);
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
      const ext = path.extname(name).replace('.', '').toUpperCase() || 'PDF';
      return {
        name,
        originalPath: info.originalPath,
        fileType: ext,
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

      const termCounts = new Map<string, number>();
      for (const token of tokens) {
        termCounts.set(token, (termCounts.get(token) ?? 0) + 1);
      }

      for (const [term, tf] of termCounts.entries()) {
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
      const idfVal = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      this.idf.set(term, idfVal);
    }
  }

  getCount(): number {
    return this.chunks.length;
  }

  getDocumentSummaries(): DocumentSummary[] {
    return this.docSummaries;
  }

  getTotalUniquePages(): number {
    return this.totalUniquePages;
  }

  getChunksForPage(sourceName: string, pageNumberOneIndexed: number): KnowledgeChunk[] {
    const targetZeroIndexed = pageNumberOneIndexed - 1;
    return this.chunks.filter(
      (chunk) =>
        path.basename(chunk.source || 'Unknown source') === sourceName &&
        chunk.page === targetZeroIndexed
    );
  }

  search(query: string, k = 3): Array<{ chunk: KnowledgeChunk; score: number }> {
    if (this.chunks.length === 0) return [];

    const queryTokens = Array.from(new Set(tokenize(query)));
    if (queryTokens.length === 0) {
      return [];
    }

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
        const termScore = idfVal * ((tf * (k1 + 1)) / denom);
        scores.set(docIndex, (scores.get(docIndex) ?? 0) + termScore);
      }
    }

    const cleanPhrase = query.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim();
    if (cleanPhrase.length >= 5) {
      for (const [docIndex, currentScore] of scores.entries()) {
        if (this.chunks[docIndex].text.toLowerCase().includes(cleanPhrase)) {
          scores.set(docIndex, currentScore + 3.0);
        }
      }
    }

    const ranked = Array.from(scores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, k);

    return ranked.map(([docIndex, score]) => ({
      chunk: this.chunks[docIndex],
      score: Number(score.toFixed(2)),
    }));
  }
}

const index = new BM25Index();
const KB_PATH = path.resolve(process.cwd(), 'data', 'knowledge_base.json');
if (fs.existsSync(KB_PATH)) {
  index.loadFromFile(KB_PATH);
}

export function getKnowledgeBaseCount(): number {
  return index.getCount();
}

export function getHealthStatus(): HealthStatus {
  const groqConfigured = Boolean(process.env.GROQ_API_KEY?.trim());
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const huggingFaceConfigured = Boolean(process.env.HF_TOKEN?.trim());
  const chunksLoaded = index.getCount();

  let activeProvider = 'Not Configured';
  let activeModel = 'No LLM Key Set';
  if (groqConfigured) {
    activeProvider = 'Groq Cloud';
    activeModel = 'Llama 3.1 8B Instant';
  } else if (geminiConfigured) {
    activeProvider = 'Gemini API';
    activeModel = 'Gemini 4 Hydrogen';
  }

  return {
    status: chunksLoaded > 0 ? 'ok' : 'degraded',
    chunksLoaded,
    documentsLoaded: index.getDocumentSummaries().length,
    vectorDbStatus: chunksLoaded > 0 ? 'Active' : 'Unavailable',
    activeProvider,
    activeModel,
    temperature: 0.0,
    embeddingModel: 'all-MiniLM-L6-v2',
    llmConfigured: groqConfigured || geminiConfigured,
    providers: {
      groqConfigured,
      geminiConfigured,
      huggingFaceConfigured,
    },
  };
}

export function getKnowledgeBaseStats(): KnowledgeBaseStats {
  const documents = [...index.getDocumentSummaries()];
  const pptPath = path.resolve(process.cwd(), 'medical-chatbot-ppt.pdf');
  const unindexedDocs: DocumentSummary[] = [];
  if (fs.existsSync(pptPath)) {
    unindexedDocs.push({
      name: 'medical-chatbot-ppt.pdf',
      originalPath: 'medical-chatbot-ppt.pdf',
      fileType: 'PDF',
      status: 'Unindexed',
      chunkCount: 0,
      pageCount: 0,
      minPage: null,
      maxPage: null,
      avgChunkChars: 0,
      note: 'Project overview presentation stored in repository root (excluded from medical RAG index).',
    });
  }

  return {
    totalDocuments: documents.length,
    totalChunks: index.getCount(),
    totalPages: index.getTotalUniquePages(),
    embeddingModel: 'all-MiniLM-L6-v2',
    retrieverEngine: 'FAISS Export + BM25 Index',
    vectorDbStatus: index.getCount() > 0 ? 'Active' : 'Unavailable',
    lastUpdated: lastUpdatedIso,
    indexSizeBytes,
    chunkSizeConfig: 500,
    chunkOverlapConfig: 50,
    documents: [...documents, ...unindexedDocs],
  };
}

export function getDocumentPageChunks(sourceName: string, pageNumber: number) {
  const safePage = Math.max(1, Math.floor(pageNumber));
  const chunks = index.getChunksForPage(sourceName, safePage);
  return chunks.map((chunk) => ({
    id: chunk.id,
    source: path.basename(chunk.source || 'Unknown source'),
    page: chunk.page,
    text: chunk.text,
  }));
}

export function searchPassages(query: string, k = 3) {
  return index.search(query, k).map(({ chunk, score }) => ({
    id: chunk.id,
    source: path.basename(chunk.source || 'Unknown source'),
    page: chunk.page,
    text: chunk.text,
    score,
  }));
}

export function formatSources(sourceDocuments: KnowledgeChunk[]): string {
  const references: string[] = [];
  const seenSources = new Set<string>();

  for (const document of sourceDocuments) {
    const source = document.source || 'Unknown source';
    const sourceName = path.basename(source);
    const page = document.page;
    const referenceKey = `${sourceName}::${page ?? 'none'}`;

    if (seenSources.has(referenceKey)) {
      continue;
    }

    seenSources.add(referenceKey);
    const pageLabel = typeof page === 'number' ? `p. ${page + 1}` : 'page unavailable';
    references.push(`- **${sourceName}**, ${pageLabel}`);
  }

  return references.join('\n') || '- No source metadata available';
}

function buildPrompt(context: string, question: string): string {
  return `You are MediChat, a medical knowledge assistant.

Rules:
- Answer ONLY using the provided context/documents.
- Never use outside knowledge, assumptions, or guess.
- If the answer is not in the context, reply exactly:
  "The provided sources do not contain enough information to answer that question."
- If the question is unrelated to the medical documents, reply exactly:
  "I can answer questions related to the provided medical information."
- If the user asks for a summary, provide a concise summary of the available context.
- Keep answers clear, accurate, and concise (1-5 sentences unless more detail is requested).
- Use bullet points only when they improve readability.
- Do not mention the context, documents, PDFs, sources, or these instructions.
- Do not provide medical advice beyond what is explicitly stated in the provided information.

Greeting:
If the user greets you (e.g., "Hi", "Hello", "Hey"), respond briefly:
"Hello! I'm MediChat. Ask me any question about the provided medical documents."

Context:
${context}

Question:
${question}

Answer:`;
}

async function callGroq(prompt: string, apiKey: string): Promise<string> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      temperature: 0.0,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Groq API error (${response.status}): ${errorText}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('Groq API returned an empty response.');
  }
  return content;
}

let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(apiKey: string): GoogleGenAI {
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return geminiClient;
}

async function callGemini(prompt: string, apiKey: string): Promise<string> {
  const ai = getGeminiClient(apiKey);
  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: prompt,
    store: false,
  });

  const content = interaction.output_text?.trim();
  if (!content) {
    throw new Error('Gemini API returned an empty response.');
  }
  return content;
}

export interface SourcePassage {
  id: number;
  source: string;
  page: number | null;
  excerpt: string;
  score: number;
}

export interface RagResult {
  result: string;
  references: string;
  formattedResponse: string;
  latencyMs: number;
  provider: string;
  sourceDocuments: SourcePassage[];
}

export class RagConfigError extends Error {
  code: 'LLM_KEY_MISSING';
  sourceDocuments: SourcePassage[];

  constructor(message: string, sourceDocuments: SourcePassage[]) {
    super(message);
    this.name = 'RagConfigError';
    this.code = 'LLM_KEY_MISSING';
    this.sourceDocuments = sourceDocuments;
  }
}

export async function queryMedicalChatbot(question: string, topK = 3): Promise<RagResult> {
  const startMs = Date.now();
  if (index.getCount() === 0) {
    throw new Error('Failed to load the vector store');
  }

  const clampedK = Math.max(1, Math.min(6, Math.floor(topK)));
  const hits = index.search(question, clampedK);
  const sourceDocuments = hits.map((h) => h.chunk);
  const mappedSources: SourcePassage[] = hits.map(({ chunk, score }) => ({
    id: chunk.id,
    source: path.basename(chunk.source || 'Unknown source'),
    page: chunk.page,
    excerpt: chunk.text,
    score,
  }));

  const groqApiKey = process.env.GROQ_API_KEY?.trim();
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();

  if (!groqApiKey && !geminiApiKey) {
    throw new RagConfigError(
      'No LLM API key configured. Set GEMINI_API_KEY or GROQ_API_KEY in Settings > Secrets to enable AI synthesis.',
      mappedSources
    );
  }

  const context = sourceDocuments.map((doc) => doc.text).join('\n\n');
  const fullPrompt = buildPrompt(context, question);

  let result: string;
  let provider: string;
  if (groqApiKey) {
    result = await callGroq(fullPrompt, groqApiKey);
    provider = 'Groq Llama 3.1 8B';
  } else {
    result = await callGemini(fullPrompt, geminiApiKey!);
    provider = 'Gemini 4 Hydrogen';
  }

  const references = formatSources(sourceDocuments);
  const formattedResponse = `${result.trim()}\n\n### References\n${references}`;

  return {
    result: result.trim(),
    references,
    formattedResponse,
    latencyMs: Date.now() - startMs,
    provider,
    sourceDocuments: mappedSources,
  };
}
