import { AppError } from './errors.js';

export const str = (v, name, { max = 1000, min = 1 } = {}) => {
  if (typeof v !== 'string' || v.trim().length < min) throw new AppError(400, `${name} is required`);
  if (v.length > max) throw new AppError(400, `${name} is too long (max ${max} characters)`);
  return v.trim();
};
export const num = (v, name, min, max, def) => {
  const n = v === undefined || v === null || v === '' ? def : Number(v);
  if (!Number.isFinite(n)) throw new AppError(400, `${name} must be a number`);
  return Math.min(max, Math.max(min, n));
};
export const oneOf = (v, name, list, def) => {
  const x = v ?? def;
  if (!list.includes(x)) throw new AppError(400, `${name} must be one of: ${list.join(', ')}`);
  return x;
};
export const uuid = (v, name = 'id') => {
  if (typeof v !== 'string' || !/^[a-f0-9-]{36}$/.test(v)) throw new AppError(400, `Invalid ${name}`);
  return v;
};
export const key = v => {
  if (typeof v !== 'string' || !/^[a-z0-9]{3,16}$/.test(v)) throw new AppError(400, 'Invalid scene key');
  return v;
};
