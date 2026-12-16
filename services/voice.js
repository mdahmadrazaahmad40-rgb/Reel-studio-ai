import { config } from '../config.js';
import { request } from '../utils/http.js';

export async function synthesize(text) {
  const voice = encodeURIComponent(config.eleven.voice || '21m00Tcm4TlvDq8ikWAM');
  const r = await request(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    label: 'ElevenLabs',
    headers: { 'xi-api-key': config.eleven.key, 'content-type': 'application/json' },
    body: JSON.stringify({ text, model_id: config.eleven.model })
  });
  return Buffer.from(await r.arrayBuffer());
}
