# REEL STUDIO AI

Black-and-gold, mobile-friendly studio that turns a topic into a finished 1080×1920 MP4 for Instagram Reels / YouTube Shorts:

**topic → Hindi/English story → scenes → visual prompts → images → voiceover → subtitles → FFmpeg assembly → MP4**

Every stage is editable by hand: scene text, prompts, durations, order, your own uploaded images/clips/voice/music.

## What is verified, and what is not

| Part | Status |
|---|---|
| FFmpeg assembly (scenes, Ken-Burns motion, voice, music mix, burned-in subtitles, H.264/AAC, 1080×1920, faststart) | **Tested** with `npm run smoke` (synthetic inputs, real FFmpeg) |
| All JS modules parse; env/capability check | **Tested** (`npm run check`) |
| Express routes, rate limiting, auth, browser UI | Written and cross-checked against each other, **not executed in the build environment** (no network to install Express). Run `npm run smoke` and then try the UI after `npm install`. |
| Anthropic, ElevenLabs, OpenAI calls | Written to their public REST APIs; **need your keys; not exercised here** |
| AI video clips (Replicate) | **Experimental / untested.** Model input schemas vary; tune `VIDEO_INPUT_TEMPLATE`. Disabled unless configured |
| Hindi subtitle glyphs | Need a Devanagari font on the server. The Dockerfile installs Noto; on bare servers install `fonts-noto-core` |

Unconfigured integrations are shown as off in the UI, return a clear 503 message, and are skipped by Auto-create. Nothing is faked.

## Quick start
```bash
# Node 20+ and FFmpeg (with libass) required
npm install
cp .env.example .env     # add keys; only ANTHROPIC_API_KEY is needed to try scripts
npm run check            # shows what is configured
npm run smoke            # proves the MP4 pipeline works on this machine
npm start                # http://localhost:3000
```
Install FFmpeg: `brew install ffmpeg` · `sudo apt install ffmpeg fonts-noto-core` · Windows: `winget install ffmpeg`.

## API configuration
| Feature | Variables | Where to get it |
|---|---|---|
| Script | `ANTHROPIC_API_KEY` (`ANTHROPIC_MODEL`) | console.anthropic.com |
| Voiceover | `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID` | elevenlabs.io → Voices → copy a voice ID that suits Hindi (model `eleven_multilingual_v2`) |
| Images | `OPENAI_API_KEY` (`OPENAI_IMAGE_MODEL`) | platform.openai.com (image models may require organization verification) |
| AI video | `VIDEO_PROVIDER=replicate`, `REPLICATE_API_TOKEN`, `REPLICATE_VIDEO_MODEL` (`owner/name`), `VIDEO_INPUT_TEMPLATE` | replicate.com. Check your chosen model's input fields, then map them in the template |
| Login | `APP_PASSWORD` | any strong password (browser prompts; username is ignored) |

Keys live only on the server. The browser talks to `/api/*`; it never sees a key. These services bill per use. Generated assets are deleted after `RETENTION_HOURS`.

## Using the app
1. Enter a topic, pick language, tone and preset → **Generate script** (or **⚡ Auto-create** to run everything).
2. Edit scenes freely; generate or upload images/voice/clips per scene (🖼 🎙 🎬 Upload), reorder ↑↓.
3. Optionally upload background music and set volume; toggle subtitles.
4. **Preview** plays the timeline in your browser (click a timeline block to jump). **Export MP4** renders on the server (progress bar), then play/download.

Scene length follows the voiceover (+0.35 s). The preset limit (Reels 90 s / Shorts 60 s by default; change `REELS_MAX_SECONDS` / `SHORTS_MAX_SECONDS`, platform limits change) is enforced at export. Subtitles are burned in: 5 words at a time, timed to the narration (estimated by word count, not speech alignment).

## Mobile setup
**Best: deploy once, use anywhere**
1. Deploy (below) with `APP_PASSWORD` set. 2. Open the HTTPS URL on your phone and log in. 3. Android Chrome: ⋮ → *Install app*; iPhone Safari: Share → *Add to Home Screen*. 4. Create the reel; download the MP4 (Android: Downloads; iPhone: Files / Share sheet) and post it.

**Same Wi-Fi as your PC:** `npm start`, find the PC's IP (`ipconfig` / `ipconfig getifaddr en0` / `hostname -I`), allow port 3000 in the firewall, open `http://<ip>:3000` on the phone.

**Android only (Termux):** install Termux (F-Droid) → `pkg install nodejs ffmpeg git` → copy the project → `npm install && cp .env.example .env` → edit keys → `npm start` → open `http://localhost:3000`. Slow but works.

Tips: rendering happens on the server, so the phone can be locked during export (progress resumes when you return, as long as the page stays loaded). Preview needs the tab open. Use Chrome/Edge or Safari 16+.

## Deployment
**Render:** push to GitHub → New → Blueprint → select repo (`render.yaml`, Docker, persistent disk at `/data`) → fill secrets, **including APP_PASSWORD**. Use a plan with ≥1 GB RAM for comfortable exports.
**Any Docker host / VPS:**
```bash
docker build -t reel-studio .
docker run -d -p 3000:3000 --env-file .env -v reel-data:/data -e STORAGE_DIR=/data --restart unless-stopped reel-studio
```
Put it behind HTTPS (Caddy/nginx/host proxy). Without Docker: Node 20 + FFmpeg + `npm start` under pm2/systemd. Only one export runs at a time per instance. Jobs and in-memory rate limits reset on restart. If you scale beyond one instance, move jobs to a shared store.

## API routes
| Route | Purpose |
|---|---|
| `GET /healthz` | health check (no auth) |
| `GET /api/status` | configured integrations, presets |
| `POST /api/script` | `{topic,lang,tone,duration,platform}` → title, story, hashtags, scenes |
| `POST /api/projects` | create workspace |
| `POST /api/projects/:id/voice` · `/image` · `/clip` | `{key,text\|prompt}` → asset URL |
| `POST /api/projects/:id/upload/:kind/:key` | raw upload (image, voice, music, clip) |
| `POST /api/projects/:id/export` | `{preset,scenes[],musicVolume,subtitles}` → `{jobId}` |
| `GET /api/jobs/:id` · `/download` | progress · MP4 |

## Structure
```
server.js            boot: storage, FFmpeg detection, cleanup timer
src/app.js           Express app (auth, headers, static, rate limit, routes, errors)
src/config.js        env parsing, presets
src/routes/          status, script, assets (voice/image/clip/upload), export (+jobs)
src/services/        script, voice, image, video, ffmpeg, exporter
src/utils/           auth, errors, http, rateLimit, storage, subtitles, validate
scripts/             check-env, smoke-test, cleanup
public/              index.html, style.css, app.js, assets/
```

## Limitations
- AI video: scenes without clips use an image with a slow pan; clip generation is experimental and slow/expensive.
- Subtitle timing is proportional, not forced-aligned. No music library (upload royalty-free tracks yourself). No user accounts (single shared password). No lockfile (run `npm install`, commit `package-lock.json`). Local disk storage only.
- Respect each provider's terms and the copyright of any music/images you upload.
