import { AppError } from './errors.js';

export function rateLimit(limit, windowMs = 60000) {
  const hits = new Map();
  setInterval(() => {
    const n = Date.now();
    for (const [k, v] of hits) if (!v.some(t => n - t < windowMs)) hits.delete(k);
  }, windowMs).unref();
  return (req, res, next) => {
    const n = Date.now();
    const a = (hits.get(req.ip) || []).filter(t => n - t < windowMs);
    a.push(n); hits.set(req.ip, a);
    if (a.length > limit) {
      res.set('Retry-After', Math.ceil(windowMs / 1000));
      return next(new AppError(429, 'Too many requests. Please wait a minute.'));
    }
    next();
  };
}
