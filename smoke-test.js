// End-to-end export test with NO external APIs: synthetic images/audio -> real FFmpeg pipeline -> verify MP4.
import { mkdir, writeFile, rm, mkdtemp } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { run, probe, detectCaps } from '../src/services/ffmpeg.js';
import { startExport, jobs } from '../src/services/exporter.js';
import { config } from '../src/config.js';

const caps = await detectCaps();
if (!caps.ffmpeg) { console.error('FFmpeg/ffprobe not found - cannot run smoke test.'); process.exit(2); }
const dir = await mkdtemp(join(tmpdir(), 'rsai-'));
const f = (...a) => run('ffmpeg', ['-y', '-loglevel', 'error', ...a], { cwd: dir });
await f('-f', 'lavfi', '-i', 'testsrc2=s=1024x1536', '-frames:v', '1', 'image-aaa1.png');
await f('-f', 'lavfi', '-i', 'smptebars=s=1024x1536', '-frames:v', '1', 'image-bbb2.png');
await f('-f', 'lavfi', '-i', 'sine=f=440:d=2', 'voice-aaa1.wav');
await f('-f', 'lavfi', '-i', 'sine=f=220:d=3', 'music-music.wav');
const scenes = [
  { key: 'aaa1', narration: 'धरती बचाओ यह हमारा घर है', duration: 4 },
  { key: 'bbb2', narration: 'Plant a tree today', duration: 3 }
];
const job = startExport({ dir, projectId: 'smoke', scenes, preset: config.presets.reels, musicVolume: 0.3, subtitles: true });
while (job.status === 'running') await new Promise(r => setTimeout(r, 300));
if (job.status !== 'done') { console.error('FAIL:', job.error); process.exit(1); }
const info = JSON.parse(await run('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', job.file]));
const v = info.streams.find(s => s.codec_type === 'video'), a = info.streams.find(s => s.codec_type === 'audio');
const dur = await probe(job.file);
const ok = v.codec_name === 'h264' && v.width === 1080 && v.height === 1920 && a?.codec_name === 'aac' && dur > 5 && dur < 7;
console.log({ video: `${v.codec_name} ${v.width}x${v.height}`, audio: a?.codec_name, duration: dur.toFixed(2), warning: job.warning || null });
console.log(ok ? 'PASS: 1080x1920 H.264/AAC MP4 exported' : 'FAIL: output did not match expectations');
if (process.argv.includes('--keep')) console.log('Output:', job.file); else await rm(dir, { recursive: true, force: true });
process.exit(ok ? 0 : 1);
