/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import apiRouter from './server/routes/api';

dotenv.config();

const isProd = process.env.NODE_ENV === 'production';
const port = parseInt(process.env.PORT || '3000', 10);

async function startServer() {
  const app = express();

  // Allow larger payload sizes to support base64 bill receipts upload easily
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // Request logger middleware
  app.use((req, res, next) => {
    console.log(`[HTTP] ${req.method} ${req.url}`);
    next();
  });

  // REST API Endpoints Route Mounting
  app.use('/api', apiRouter);

  if (isProd) {
    // Serve production static build
    const distPath = path.join(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    } else {
      console.warn('[SERVER] Warning:dist folder does not exist. Run "npm run build" first.');
      app.get('*', (req, res) => {
        res.status(404).send('Static build files not found.');
      });
    }
  } else {
    // Programmatically initialize Vite dev server as middleware
    console.log('[SERVER] Running in DEVELOPMENT mode, spinning up Vite compiler pipeline...');
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    
    // Inject Vite middleware
    app.use(vite.middlewares);
  }

  // Error recovery middleware
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('[SERVER ERROR]:', err);
    res.status(500).json({ error: 'Internal server architecture recovery triggered.' });
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`[SYSTEM ONLINE] Full-Stack Server listening precisely on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('[START FAILURE] Failed initializing service servers:', err);
  process.exit(1);
});
