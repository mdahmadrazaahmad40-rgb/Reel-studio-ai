import { Router } from 'express';
import express from 'express';
import { wrap, AppError } from '../utils/errors.js';
import { str, num, oneOf, key, uuid } from '../utils/validate.js';
import { config } from '../config.js';
import { ensureProject } from '../utils/storage.js';
import { startExport, jobs } from '../services/exporter.js';
import { rateLimit } from '../utils/rateLimit.js';

const r = Router();

r.post('/projects/:id/export', rateLimit(8), express.json({ limit: '1mb' }), wrap(async (req, res) => {
  const dir = await ensureProject(req.params.id);
  const b = req.body || {};
  const presetKey = oneOf(b.preset, 'preset', Object.keys(config.presets), 'reels');
  if (!Array.isArray(b.scenes) || !b.scenes.length || b.scenes.length > 40) throw new AppError(400, 'Provide 1–40 scenes');
  const scenes = b.scenes.map((s, i) => ({
    key: key(s?.key),
    narration: typeof s.narration === 'string' ? str(s.narration, `scene ${i + 1} narration`, { max: 1500, min: 0 }) : '',
    duration: num(s.duration, 'duration', 1, 60, 5)
  }));
  const job = startExport({
    dir, projectId: req.params.id, scenes, preset: config.presets[presetKey],
    musicVolume: num(b.musicVolume, 'musicVolume', 0, 1, 0.25), subtitles: b.subtitles !== false
  });
  res.status(202).json({ jobId: job.id });
}));

const view = j => ({ id: j.id, status: j.status, progress: j.progress, message: j.message, error: j.error, warning: j.warning, url: j.status === 'done' ? `/api/jobs/${j.id}/download` : undefined });
r.get('/jobs/:jobId', wrap(async (req, res) => {
  const j = jobs.get(uuid(req.params.jobId, 'job id'));
  if (!j) throw new AppError(404, 'Job not found');
  res.json(view(j));
}));
r.get('/jobs/:jobId/download', wrap(async (req, res) => {
  const j = jobs.get(uuid(req.params.jobId, 'job id'));
  if (!j || j.status !== 'done') throw new AppError(404, 'Export not ready');
  res.download(j.file, 'reel-studio-ai.mp4');
}));
export default r;
