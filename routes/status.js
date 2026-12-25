import { Router } from 'express';
import { configured, config } from '../config.js';
import { caps } from '../services/ffmpeg.js';

const r = Router();

// आपका मौजूदा /status रूट
r.get('/status', (req, res) => {
  res.json({
    ...configured(),
    ffmpeg: caps.ffmpeg,
    presets: config.presets,
    voiceIdSet: Boolean(config.voiceId) // अगर आपकी पुरानी लाइन में कुछ और था तो उसे यहाँ रख सकते हैं
  });
});

// नया हेल्थ चेक रूट (Render और /api/healthz के लिए)
r.get('/healthz', (req, res) => {
  res.status(200).json({ ok: true, status: 'alive' });
});

export default r;

