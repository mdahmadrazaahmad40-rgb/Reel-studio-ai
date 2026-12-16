import { mkdir } from 'fs/promises';
import { config, configured } from './src/config.js';
import { createApp } from './src/app.js';
import { detectCaps } from './src/services/ffmpeg.js';
import { cleanupOld } from './src/utils/storage.js';

await mkdir(config.storageDir, { recursive: true });
const caps = await detectCaps();
const c = configured();
console.log('Integrations:', { ...c, ffmpeg: caps.ffmpeg, subtitles: caps.ass });
if (!config.password) console.warn('⚠ APP_PASSWORD is not set: anyone who can reach this server can spend your API credits.');
setInterval(() => cleanupOld().catch(() => {}), 3600e3).unref();
cleanupOld().catch(() => {});
createApp().listen(config.port, '0.0.0.0', () => console.log(`REEL STUDIO AI → http://localhost:${config.port}`));
