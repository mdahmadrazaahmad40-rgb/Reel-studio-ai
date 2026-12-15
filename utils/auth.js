import { timingSafeEqual } from 'crypto';
import { config } from '../config.js';

const want = Buffer.from(config.password);
export function basicAuth(req, res, next) {
  if (!config.password) return next();
  const h = req.headers.authorization || '';
  const pass = h.startsWith('Basic ') ? Buffer.from(h.slice(6), 'base64').toString().split(':').slice(1).join(':') : '';
  const given = Buffer.from(pass);
  if (given.length === want.length && timingSafeEqual(given, want)) return next();
  res.set('WWW-Authenticate', 'Basic realm="Reel Studio AI"').status(401).send('Login required');
}

