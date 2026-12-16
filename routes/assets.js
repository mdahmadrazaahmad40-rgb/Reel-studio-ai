import { Router } from 'express';
import express from 'express';
import { readFile } from 'fs/promises';
import { wrap, AppError } from '../utils/errors.js';
import { str, key, oneOf } from '../utils/validate.js';
import { configured } from '../config.js';
import { createProject, ensureProject, saveAsset, findAsset, MIME_EXT, KINDS } from '../utils/storage.js';
import { synthesize } from '../services/voice.js';
import { generateImage } from '../services/image.js';
import { generateClip } from '../services/video.js';
import { probe, caps } from '../services/ffmpeg.js';

const r = Router();
const json = express.json({ limit: '50kb' });
const need = (flag, msg) => { if (!configured()[flag]) throw new AppError(503, msg); };
const MIME_KIND = { image: 'image/', voice: 'audio/', music: 'audio/', clip: 'video/mp4' };

r.post('/', wrap(async (req, res) => res.status(201).json({ id: await createProject() })));

// Upload your own image / voice / music / clip (raw body, Content-Type = file mime)
r.post('/:id/upload/:kind/:key', express.raw({ type: () => true, limit: '60mb' }), wrap(async (req, res) => {
  const kind = oneOf(req.params.kind, 'kind', Object.keys(KINDS));
  const mime = (req.headers['content-type'] || '').split(';')[0].trim();
  if (!mime.startsWith(MIME_KIND[kind])) throw new AppError(415, `Expected a ${kind} file`);
  if (!Buffer.isBuffer(req.body) || !req.body.length) throw new AppError(400, 'Empty upload');
  res.json(await saveAsset(req.params.id, kind, key(req.params.key), req.body, MIME_EXT[mime]));
}));

r.post('/:id/voice', json, wrap(async (req, res) => {
  need('voice', 'ELEVENLABS_API_KEY is not configured on the server');
  const text = str(req.body?.text, 'text', { max: 1500 });
  const a = await saveAsset(req.params.id, 'voice', key(req.body.key), await synthesize(text), 'mp3');
  const dir = await ensureProject(req.params.id);
  res.json({ url: a.url, duration: caps.ffmpeg ? await probe(await findAsset(dir, 'voice', req.body.key)) : null });
}));

r.post('/:id/image', json, wrap(async (req, res) => {
  need('image', 'OPENAI_API_KEY is not configured on the server');
  const prompt = str(req.body?.prompt, 'prompt', { max: 3000 });
  const a = await saveAsset(req.params.id, 'image', key(req.body.key), await generateImage(prompt), 'png');
  res.json({ url: a.url });
}));

r.post('/:id/clip', json, wrap(async (req, res) => {
  need('video', 'AI video provider is not configured (VIDEO_PROVIDER, REPLICATE_API_TOKEN, REPLICATE_VIDEO_MODEL)');
  const prompt = str(req.body?.prompt, 'prompt', { max: 3000 });
  const k = key(req.body.key), dir = await ensureProject(req.params.id);
  const img = await findAsset(dir, 'image', k);
  const imageDataUrl = img ? `data:image/${img.endsWith('png') ? 'png' : 'jpeg'};base64,${(await readFile(img)).toString('base64')}` : '';
  const a = await saveAsset(req.params.id, 'clip', k, await generateClip({ prompt, imageDataUrl }), 'mp4');
  res.json({ url: a.url });
}));
export default r;
