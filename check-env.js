import { configured, config } from '../src/config.js';
import { detectCaps } from '../src/services/ffmpeg.js';

const major = +process.versions.node.split('.')[0];
const caps = await detectCaps();
const c = configured();
const row = (n, ok, hint) => console.log(`${ok ? '✔' : '✖'} ${n.padEnd(22)} ${ok ? 'ready' : hint}`);
console.log(`Node ${process.versions.node}`);
row('Node 20+', major >= 20, 'upgrade Node');
row('FFmpeg + ffprobe', caps.ffmpeg, 'install FFmpeg (MP4 export disabled)');
row('FFmpeg libass', caps.ass, 'subtitles will be skipped');
row('Script (Anthropic)', c.script, 'set ANTHROPIC_API_KEY');
row('Voice (ElevenLabs)', c.voice, 'set ELEVENLABS_API_KEY');
row('Images (OpenAI)', c.image, 'set OPENAI_API_KEY');
row('AI video provider', c.video, 'optional: VIDEO_PROVIDER=replicate + token + model');
row('APP_PASSWORD', !!config.password, 'set it before deploying publicly');
process.exit(major >= 20 ? 0 : 1);
