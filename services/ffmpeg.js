import { spawn } from 'child_process';
import { AppError } from '../utils/errors.js';

export const caps = { ffmpeg: false, ass: false };

export function run(bin, args, { cwd } = {}) {
  return new Promise((ok, no) => {
    const p = spawn(bin, args, { cwd });
    let out = '', err = '';
    p.stdout.on('data', d => (out += d));
    p.stderr.on('data', d => { err += d; if (err.length > 8000) err = err.slice(-4000); });
    p.on('error', e => no(new AppError(500, `${bin} not available: ${e.message}`)));
    p.on('close', c => (c ? no(new AppError(500, `${bin} failed: ${err.slice(-400)}`)) : ok(out)));
  });
}
export async function probe(file) {
  const out = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file]);
  return parseFloat(out) || 0;
}
export async function detectCaps() {
  try {
    await run('ffmpeg', ['-version']); await run('ffprobe', ['-version']);
    caps.ffmpeg = true;
    caps.ass = /\bass\s+V->V/.test(await run('ffmpeg', ['-hide_banner', '-filters']));
  } catch { caps.ffmpeg = false; caps.ass = false; }
  return caps;
}
