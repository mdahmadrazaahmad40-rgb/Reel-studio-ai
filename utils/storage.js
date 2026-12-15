import { mkdir, rm, readdir, stat, writeFile } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { config } from '../config.js';
import { AppError } from './errors.js';
import { uuid, key } from './validate.js';

export const KINDS = {
  image: ['png', 'jpg', 'webp'], voice: ['mp3', 'wav', 'm4a'], music: ['mp3', 'wav', 'm4a', 'aac', 'ogg'], clip: ['mp4']
};
export const MIME_EXT = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3',
  'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac',
  'audio/ogg': 'ogg', 'video/mp4': 'mp4'
};

export const projectDir = id => join(config.storageDir, uuid(id, 'project id'));

export async function createProject() {
  const id = randomUUID();
  await mkdir(projectDir(id), { recursive: true });
  return id;
}
export async function ensureProject(id) {
  const dir = projectDir(id);
  try { await stat(dir); } catch { throw new AppError(404, 'Project not found (expired?). Start a new project.'); }
  return dir;
}
export async function saveAsset(id, kind, k, buf, ext) {
  if (!KINDS[kind]) throw new AppError(400, 'Invalid asset kind');
  if (!KINDS[kind].includes(ext)) throw new AppError(415, `Unsupported ${kind} format .${ext}`);
  const dir = await ensureProject(id);
  key(k);
  await removeAsset(dir, kind, k);
  const name = `${kind}-${k}.${ext}`;
  await writeFile(join(dir, name), buf);
  return { name, url: `/media/${id}/${name}?v=${Date.now()}` };
}
export async function findAsset(dir, kind, k) {
  const files = await readdir(dir).catch(() => []);
  const f = files.find(x => x.startsWith(`${kind}-${k}.`));
  return f ? join(dir, f) : null;
}
async function removeAsset(dir, kind, k) {
  const f = await findAsset(dir, kind, k);
  if (f) await rm(f, { force: true });
}
export async function cleanupOld() {
  const limit = Date.now() - config.retentionHours * 3600e3;
  const dirs = await readdir(config.storageDir).catch(() => []);
  let n = 0;
  for (const d of dirs) {
    const p = join(config.storageDir, d);
    const s = await stat(p).catch(() => null);
    if (s?.isDirectory() && s.mtimeMs < limit) { await rm(p, { recursive: true, force: true }); n++; }
  }
  return n;
}
