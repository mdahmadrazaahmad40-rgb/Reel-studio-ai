// Subtitle chunking shared in spirit with public/app.js (5 words per caption, time ∝ word count)
export function chunkWords(text, n = 5) {
  const w = String(text || '').trim().split(/\s+/).filter(Boolean);
  const out = [];
  for (let i = 0; i < w.length; i += n) out.push(w.slice(i, i + n));
  return out;
}
const ts = s => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${sec.toFixed(2).padStart(5, '0')}`;
};
const esc = t => t.replace(/[{}]/g, '').replace(/\n/g, '\\N');

// scenes: [{text, start, duration}] -> ASS file text (gold text, black outline, lower third)
export function buildAss(scenes, { width, height }) {
  const lines = [];
  for (const s of scenes) {
    const chunks = chunkWords(s.text);
    const words = chunks.reduce((a, c) => a + c.length, 0) || 1;
    let t = s.start;
    for (const c of chunks) {
      const d = s.duration * (c.length / words);
      lines.push(`Dialogue: 0,${ts(t)},${ts(t + d)},Main,,0,0,0,,${esc(c.join(' '))}`);
      t += d;
    }
  }
  return `[Script Info]
ScriptType: v4.00+
PlayResX: ${width}
PlayResY: ${height}
WrapStyle: 0

[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Main,Noto Sans Devanagari,70,&H0037AFD4,&H000000FF,&H00000000,&H99000000,-1,0,0,0,100,100,0,0,1,6,2,2,80,80,${Math.round(height * 0.2)},1

[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
${lines.join('\n')}
`;
}
