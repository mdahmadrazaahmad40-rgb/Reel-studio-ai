import { join } from 'path';
import { mkdir, writeFile, rename, rm } from 'fs/promises';
import { randomUUID } from 'crypto';
import { AppError } from '../utils/errors.js';
import { findAsset } from '../utils/storage.js';
import { buildAss } from '../utils/subtitles.js';
import { run, probe, caps } from './ffmpeg.js';

export const jobs = new Map();

export function startExport(opts) {
  if (!caps.ffmpeg) throw new AppError(501, 'FFmpeg/ffprobe not found on the server. Install FFmpeg to enable MP4 export.');
  for (const [id, j] of jobs) if (Date.now() - j.created > 2 * 3600e3) jobs.delete(id);
  if ([...jobs.values()].some(j => j.status === 'running')) throw new AppError(429, 'Another export is running. Try again shortly.');
  const job = { id: randomUUID(), projectId: opts.projectId, status: 'running', progress: 0, message: 'Starting…', created: Date.now() };
  jobs.set(job.id, job);
  assemble(opts, job)
    .then(file => { job.file = file; job.progress = 1; job.status = 'done'; job.message = 'Done'; })
    .catch(e => { job.status = 'error'; job.error = e.message; });
  return job;
}

async function segment({ work, i, s, W, H, fps }) {
  const d = s.d.toFixed(3), out = `seg-${i}.mp4`;
  const args = ['-y', '-loglevel', 'error'];
  let vf;
  if (s.clip) {
    args.push('-stream_loop', '-1', '-i', s.clip);
    vf = `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=${fps},format=yuv420p`;
  } else if (s.image) {
    const SW = Math.round((W * 1.1) / 2) * 2, SH = Math.round((H * 1.1) / 2) * 2;
    args.push('-loop', '1', '-framerate', String(fps), '-i', s.image);
    vf = `scale=${SW}:${SH}:force_original_aspect_ratio=increase,crop=${W}:${H}:x='(iw-${W})/2':y='(ih-${H})*t/${d}',fps=${fps},format=yuv420p`;
  } else {
    args.push('-f', 'lavfi', '-i', `color=c=0x0a0a0a:s=${W}x${H}:r=${fps}`);
    vf = 'format=yuv420p';
  }
  if (s.voice) args.push('-i', s.voice); else args.push('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo');
  args.push('-t', d, '-map', '0:v', '-map', '1:a', '-vf', vf, '-af', 'apad,aresample=44100',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-ac', '2', out);
  await run('ffmpeg', args, { cwd: work });
}

async function assemble({ dir, projectId, scenes, preset, musicVolume, subtitles }, job) {
  const { width: W, height: H, fps } = preset;
  const work = join(dir, `work-${job.id}`);
  await mkdir(work, { recursive: true });
  try {
    const items = []; let total = 0;
    for (const s of scenes) {
      const voice = await findAsset(dir, 'voice', s.key);
      const image = await findAsset(dir, 'image', s.key);
      const clip = await findAsset(dir, 'clip', s.key);
      let d = voice ? (await probe(voice)) + 0.35 : s.duration;
      d = Math.min(60, Math.max(1, d));
      items.push({ ...s, voice, image, clip, d, start: total });
      total += d;
    }
    if (total > preset.maxSeconds + 0.5)
      throw new AppError(400, `Video is ${Math.round(total)}s but the ${preset.label} preset allows ${preset.maxSeconds}s. Shorten scenes.`);
    for (let i = 0; i < items.length; i++) {
      job.message = `Rendering scene ${i + 1}/${items.length}`;
      await segment({ work, i, s: items[i], W, H, fps });
      job.progress = (i + 1) / (items.length + 1);
    }
    job.message = 'Assembling final MP4…';
    await writeFile(join(work, 'list.txt'), items.map((_, i) => `file 'seg-${i}.mp4'`).join('\n'));
    await run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c', 'copy', 'joined.mp4'], { cwd: work });

    const music = await findAsset(dir, 'music', 'music');
    let subs = subtitles;
    if (subs && !caps.ass) { subs = false; job.warning = 'This FFmpeg build has no libass; subtitles were skipped.'; }
    if (subs) await writeFile(join(work, 'subs.ass'), buildAss(items.map(s => ({ text: s.narration, start: s.start, duration: s.d })), { width: W, height: H }));

    const args = ['-y', '-loglevel', 'error', '-i', 'joined.mp4'];
    if (music) args.push('-stream_loop', '-1', '-i', music);
    const fc = []; let vmap = '0:v', amap = '0:a';
    if (subs) { fc.push('[0:v]ass=subs.ass[v]'); vmap = '[v]'; }
    if (music) { fc.push(`[1:a]volume=${musicVolume}[m]`, '[0:a][m]amix=inputs=2:duration=first:dropout_transition=0,volume=2[a]'); amap = '[a]'; }
    if (fc.length) args.push('-filter_complex', fc.join(';'));
    args.push('-map', vmap, '-map', amap, '-t', total.toFixed(3));
    if (subs) args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-r', String(fps));
    else args.push('-c:v', 'copy');
    if (music) args.push('-c:a', 'aac', '-b:a', '192k'); else args.push('-c:a', 'copy');
    args.push('-movflags', '+faststart', 'final.mp4');
    await run('ffmpeg', args, { cwd: work });
    const out = join(dir, `export-${job.id}.mp4`);
    await rename(join(work, 'final.mp4'), out);
    return out;
  } finally { await rm(work, { recursive: true, force: true }); }
}
