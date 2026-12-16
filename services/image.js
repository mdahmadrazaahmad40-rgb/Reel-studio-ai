import { config } from '../config.js';
import { AppError } from '../utils/errors.js';
import { request } from '../utils/http.js';

export async function generateImage(prompt) {
  const r = await request('https://api.openai.com/v1/images/generations', {
    label: 'OpenAI', timeout: 150000,
    headers: { Authorization: `Bearer ${config.openai.key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: config.openai.model, prompt: `${prompt}\nVertical 9:16 composition. No text, captions or logos.`, size: '1024x1536', n: 1 })
  });
  const j = await r.json();
  const b64 = j.data?.[0]?.b64_json;
  if (b64) return Buffer.from(b64, 'base64');
  const url = j.data?.[0]?.url;
  if (!url) throw new AppError(502, 'OpenAI returned no image');
  return Buffer.from(await (await request(url, { method: 'GET', label: 'Image download' })).arrayBuffer());
}
