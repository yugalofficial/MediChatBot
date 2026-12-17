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

class BM25Index {
  private chunks: KnowledgeChunk[] = [];
  private docLengths: number[] = [];
  private avgDocLength = 1;
  private invertedIndex = new Map<string, Posting[]>();
  private idf = new Map<string, number>();

  loadFromFile(filePath: string): void {
    const raw = fs.readFileSync(filePath, 'utf-8');
    this.chunks = JSON.parse(raw) as KnowledgeChunk[];
    this.buildIndex();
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

  search(query: string, k = 3): KnowledgeChunk[] {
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

    // Small phrase boost when normalized query appears contiguously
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

    return ranked.map(([docIndex]) => this.chunks[docIndex]);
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

export interface RagResult {
  result: string;
  references: string;
  formattedResponse: string;
  sourceDocuments: Array<{ source: string; page: number | null }>;
}

export async function queryMedicalChatbot(question: string): Promise<RagResult> {
  if (index.getCount() === 0) {
    throw new Error('Failed to load the vector store');
  }

  const sourceDocuments = index.search(question, 3);
  const context = sourceDocuments.map((doc) => doc.text).join('\n\n');
  const fullPrompt = buildPrompt(context, question);

  const groqApiKey = process.env.GROQ_API_KEY?.trim();
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();

  let result: string;
  if (groqApiKey) {
    result = await callGroq(fullPrompt, groqApiKey);
  } else if (geminiApiKey) {
    result = await callGemini(fullPrompt, geminiApiKey);
  } else {
    throw new Error(
      'No LLM API key configured. Set GEMINI_API_KEY or GROQ_API_KEY in Settings > Secrets.'
    );
  }

  const references = formatSources(sourceDocuments);
  const formattedResponse = `${result.trim()}\n\n### References\n${references}`;

  return {
    result: result.trim(),
    references,
    formattedResponse,
    sourceDocuments: sourceDocuments.map((d) => ({
      source: path.basename(d.source || 'Unknown source'),
      page: d.page,
    })),
  };
}
