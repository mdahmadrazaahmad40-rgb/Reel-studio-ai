import 'dotenv/config';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const e = process.env;
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const num = (v, d) => (Number.isFinite(+v) && v !== undefined && v !== '' ? +v : d);

export const config = {
root: '.',
  
  port: num(e.PORT, 3000),
  password: e.APP_PASSWORD || '',
  storageDir: e.STORAGE_DIR || join(root, 'storage'),
  retentionHours: num(e.RETENTION_HOURS, 24),
  rateLimitPerMin: num(e.RATE_LIMIT_PER_MIN, 60),
  anthropic: { key: e.ANTHROPIC_API_KEY || '', model: e.ANTHROPIC_MODEL || 'claude-sonnet-5-5' },
  eleven: { key: e.ELEVENLABS_API_KEY || '', voice: e.ELEVENLABS_VOICE_ID || '', model: e.ELEVENLABS_MODEL || 'eleven_multilingual_v2' },
  openai: { key: e.OPENAI_API_KEY || '', model: e.OPENAI_IMAGE_MODEL || 'gpt-image-1' },
  video: {
    provider: (e.VIDEO_PROVIDER || 'none').toLowerCase(),
    token: e.REPLICATE_API_TOKEN || '',
    model: e.REPLICATE_VIDEO_MODEL || '',
    inputTemplate: e.VIDEO_INPUT_TEMPLATE || '{"prompt":"{{prompt}}","image":"{{image}}"}'
  },
  // Platform limits change; adjust maxSeconds here or via your own fork.
  presets: {
    reels: { label: 'Instagram Reels', width: 1080, height: 1920, fps: 30, maxSeconds: num(e.REELS_MAX_SECONDS, 90) },
    shorts: { label: 'YouTube Shorts', width: 1080, height: 1920, fps: 30, maxSeconds: num(e.SHORTS_MAX_SECONDS, 60) }
  }
};

export const configured = () => ({
  script: !!config.anthropic.key,
  voice: !!config.eleven.key,
  image: !!config.openai.key,
  video: config.video.provider === 'replicate' && !!config.video.token && !!config.video.model
});
