import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { getKnowledgeBaseCount, queryMedicalChatbot } from './server/rag.ts';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      chunksLoaded: getKnowledgeBaseCount(),
    });
  });

  app.post('/api/chat', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Prompt must be a non-empty string.' });
      return;
    }

    try {
      const response = await queryMedicalChatbot(prompt);
      res.json(response);
    } catch (error) {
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
    app.get('*', (_req, res) => {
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
