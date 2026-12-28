export type ActiveView = 'chat' | 'history' | 'kb' | 'documents' | 'settings' | 'about';

export interface SourcePassage {
  id: number;
  source: string;
  page: number | null;
  excerpt: string;
  score: number;
}

export type PreferredProvider = 'auto' | 'gemini' | 'groq' | 'grok';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  latencyMs?: number;
  provider?: string;
  sourceDocuments?: SourcePassage[];
  followUps?: string[];
  thoughtSteps?: string[];
  thoughtDurationMs?: number;
  stopped?: boolean;
  status?: 'ok' | 'no_context' | 'error' | 'key_missing';
  errorText?: string;
  failedQuery?: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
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
    grokConfigured?: boolean;
    huggingFaceConfigured: boolean;
  };
}

export interface CorpusSearchHit {
  id: number;
  source: string;
  page: number | null;
  text: string;
  score: number;
}

export interface DocumentPageChunk {
  id: number;
  source: string;
  page: number | null;
  text: string;
}
