// Configurable AI video provider. Currently implemented: Replicate (image/text -> video).
// Each Replicate model has its own input schema, so VIDEO_INPUT_TEMPLATE maps {{prompt}} and {{image}}.
// NOTE: not verified against a live account in this repo's test run; see README.
import { config } from '../config.js';
import { AppError } from '../utils/errors.js';
import { request } from '../utils/http.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function generateClip({ prompt, imageDataUrl }) {
  const v = config.video;
  let input;
  try {
    const raw = v.inputTemplate
      .replaceAll('{{prompt}}', JSON.stringify(prompt).slice(1, -1))
      .replaceAll('{{image}}', imageDataUrl || '');
    input = Object.fromEntries(Object.entries(JSON.parse(raw)).filter(([, x]) => x !== ''));
  } catch { throw new AppError(500, 'VIDEO_INPUT_TEMPLATE is not valid JSON'); }
  const headers = { Authorization: `Bearer ${v.token}`, 'content-type': 'application/json' };
  const made = await (await request(`https://api.replicate.com/v1/models/${v.model}/predictions`, {
    label: 'Replicate', headers, body: JSON.stringify({ input })
  })).json();
  let p = made;
  for (let i = 0; i < 100 && !['succeeded', 'failed', 'canceled'].includes(p.status); i++) {
    await sleep(3000);
    p = await (await request(p.urls.get, { method: 'GET', label: 'Replicate', headers })).json();
  }
  if (p.status !== 'succeeded') throw new AppError(502, `Video generation ${p.status === 'failed' ? 'failed: ' + (p.error || '') : 'timed out'}`);
  const url = Array.isArray(p.output) ? p.output[0] : p.output;
  if (typeof url !== 'string') throw new AppError(502, 'Video provider returned no file URL');
  return Buffer.from(await (await request(url, { method: 'GET', label: 'Clip download', timeout: 120000 })).arrayBuffer());
}
