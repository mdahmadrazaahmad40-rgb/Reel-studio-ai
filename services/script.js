import { Router } from 'express';
import express from 'express';
import { wrap, AppError } from '../utils/errors.js';
import { str, num, oneOf } from '../utils/validate.js';
import { configured } from '../config.js';
import { generateScript } from '../services/script.js';

const r = Router();
r.post('/script', express.json({ limit: '100kb' }), wrap(async (req, res) => {
  if (!configured().script) throw new AppError(503, 'ANTHROPIC_API_KEY is not configured on the server');
  const b = req.body || {};
  res.json(await generateScript({
    topic: str(b.topic, 'topic', { max: 1000 }),
    lang: oneOf(b.lang, 'lang', ['hi', 'en'], 'hi'),
    tone: oneOf(b.tone, 'tone', ['cinematic', 'funny', 'emotional', 'motivational', 'educational'], 'cinematic'),
    duration: num(b.duration, 'duration', 10, 180, 30),
    platform: oneOf(b.platform, 'platform', ['reels', 'shorts'], 'reels')
  }));
}));
export default r;
