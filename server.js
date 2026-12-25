import express from 'express';
import { join } from 'path';
import { config } from './config.js';
import { basicAuth } from './utils/auth.js';
import { rateLimit } from './utils/rateLimit.js';
import { notFound, errorHandler } from './utils/errors.js';
import status from './routes/status.js';
import script from './routes/script.js';
import assets from './routes/assets.js';
import exporter from './routes/export.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.get('/healthz', (req, res) => res.send('ok'));
app.get('/', (req, res) => res.sendFile('index.html', { root: '.' }));
  'index.html')));
  app.use(basicAuth);
  app.use((req, res, next) => { res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' }); next(); });
  app.use(express.static(join(config.root, 'public')));
  app.use('/media', express.static(config.storageDir, { index: false, dotfiles: 'deny' }));
  app.use('/api', rateLimit(config.rateLimitPerMin));
  app.use('/api', status);
  app.use('/api', script);
  app.use('/api/projects', assets);
  app.use('/api', exporter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}const app = createApp();
const port = config.port || process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server started on port ${port}`);
});

