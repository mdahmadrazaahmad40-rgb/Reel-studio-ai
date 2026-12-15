import { Router } from 'express';
import { configured, config } from '../config.js';
import { caps } from '../services/ffmpeg.js';

const r = Router();
r.get('/status', (req, res) => res.json({
  ...configured(), ffmpeg: caps.ffmpeg, subtitles: caps.ffmpeg && caps.ass,
  presets: config.presets, voiceIdSet: !!config.eleven.voice
}));
export default r;
