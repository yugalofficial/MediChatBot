import dotenv from 'dotenv';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  RagConfigError,
  getDocumentPageChunks,
  getHealthStatus,
  getKnowledgeBaseCount,
  getKnowledgeBaseStats,
  queryMedicalChatbot,
  searchPassages,
} from './server/rag.ts';

dotenv.config({ path: '.env.local' });
dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json(getHealthStatus());
  });

  app.get('/api/stats', (_req, res) => {
    res.json(getKnowledgeBaseStats());
  });

  app.get('/api/document/pages', (req, res) => {
    const source = typeof req.query?.source === 'string' ? req.query.source.trim() : '';
    const page = typeof req.query?.page === 'string' ? Number(req.query.page) : 1;
    if (!source) {
      res.status(400).json({ error: 'Source document name is required.' });
      return;
    }
    res.json({
      source,
      page: Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1,
      chunks: getDocumentPageChunks(source, Number.isFinite(page) ? page : 1),
    });
  });

  app.get('/api/search', (req, res) => {
    const q = typeof req.query?.q === 'string' ? req.query.q.trim() : '';
    const k = typeof req.query?.k === 'string' ? Number(req.query.k) : 3;
    if (!q) {
      res.json({ passages: [] });
      return;
    }
    const startMs = Date.now();
    const passages = searchPassages(q, Number.isFinite(k) ? Math.max(1, Math.min(10, Math.floor(k))) : 3);
    res.json({ passages, latencyMs: Date.now() - startMs });
  });

  app.post('/api/chat', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const topK = typeof req.body?.topK === 'number' ? req.body.topK : 3;
    const preferredProvider =
      req.body?.preferredProvider === 'gemini' ||
      req.body?.preferredProvider === 'groq' ||
      req.body?.preferredProvider === 'grok' ||
      req.body?.preferredProvider === 'auto'
        ? req.body.preferredProvider
        : 'auto';
    if (!prompt) {
      res.status(400).json({ error: 'Prompt must be a non-empty string.' });
      return;
    }

    try {
      const response = await queryMedicalChatbot(prompt, topK, preferredProvider);
      res.json(response);
    } catch (error) {
      if (error instanceof RagConfigError) {
        res.status(503).json({
          error: error.message,
          code: error.code,
          sourceDocuments: error.sourceDocuments,
        });
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      console.error('[MediChat API Error]', message);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `MediChat server running on http://0.0.0.0:${PORT} (${getKnowledgeBaseCount()} medical chunks loaded)`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start MediChat server:', err);
  process.exit(1);
});
