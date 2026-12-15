export class AppError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
export const notFound = (req, res) => res.status(404).json({ error: 'Not found' });
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || (err.type === 'entity.too.large' ? 413 : err.type === 'entity.parse.failed' ? 400 : 500);
  if (status >= 500 && !(err instanceof AppError)) console.error(err);
  res.status(status).json({ error: String(err.message || 'Server error').slice(0, 400) });
};
