# KuralDesk AI (குரல்டெஸ்க் AI)

**Voice-First Kirana & Maligai POS — Built for Scaler × Wispr Flow: India Runs on Voice Hackathon**

KuralDesk AI is an eyes-free, Tamil-first voice assistant for neighbourhood *Annachi* (Kirana/Maligai) shopkeepers. Instead of typing on small screens or navigating complex English POS menus, the shopkeeper taps **`தட்டிப் பேசுங்க`**, speaks naturally in Tamil or Tanglish, reviews the live preview if needed, and taps **`✓`**—KuralDesk AI deducts inventory, tracks *udhaar* (credit) / GPay / Cash, saves dynamic items in Tamil script, and replies aloud in natural colloquial Tamil.

---

## Key Capabilities (Current Architecture)

- **Deliberate Tap-to-Speak Capture (`Record → Preview → 🔄 / ✓`):** Clean header (no background auto-listening overhead), real-time editable `#livePreviewBox` (streamed live on Desktop Chrome, on-demand `👀 உரை பார்` on Android), and 1-tap `🔄` Retalk.
- **Ultra-Fast Dual-API Voice & Reasoning Pipeline:**
  - **STT Race (`api/agent.js`):** Parallel transcription via Groq **`whisper-large-v3`** (with Tamil Kirana vocabulary prompt) + **`gemini-3.8-flash`** audio-to-text + optional Sarvam **`saaras:v4`**, protected by per-request timeouts (`4.5s`) and a fast-winner `350ms` race window so voice never hangs.
  - **LLM Router (`router.js` + `api/parse.js`):** Runs **`openai/gpt-oss-120b`** (`reasoning_effort: "medium"`) and Google **`gemini-3.8-flash`** → **`gemini-4-hydrogen`** → **`gemini-3.6-flash`** in parallel with `5s` upstream timeouts and a `450ms` fast-winner race window, backed by instant zero-key local fallback (`tryLocalFastPath()`).
- **Dynamic Tamil Stock & `< 5%` Red Alert (`src/data/staticStore.js` v3.2):**
  - Voice-added items (`"சீரக சம்பா 50 கிலோ ஆட் பண்ணு"`) are stored in canonical Tamil script (translated dynamically only when switched to `EN`).
  - Unlimited stock tracking (no `/ 50` or `/ 100` max caps): restocking resets the new total as the **`100%`** baseline (`baselineQty`), depletes proportionally on sales, and highlights rows in **Red (`#DC2626`)** strictly below **`5%`**.
- **3-Way Payment Modes & Ledger Editing:** Separates **`ரொக்கம்` (Cash)**, **`📱 GPay`**, and **`கடன்` (Udhaar)** cleanly, supports quick inline **`✏️ திருத்து` (Edit)** and **`🗑️ நீக்கு` (Delete)** on any recent bill, 10-second Undo, CSV export (`📥 CSV`), Clear Voice Log (`🗑️ அழி`), and `/admin` Voice Studio.

---

## Docker Setup Guide (Conditions, Templates & Rules)

KuralDesk AI is built to boot cleanly in **zero-key offline mode** or **cloud-AI mode** inside a minimal `node:22-alpine` container on port `3000`.

### 1. Conditions & Prerequisites

Before running Docker, verify these environment conditions:
1. **Docker Engine & Compose v2:** Docker Desktop (Windows/macOS) or Docker Engine `24+` with `docker compose` plugin installed.
2. **Free Host Port `3000`:** Port `3000` must be available on the host machine (or remapped in `docker-compose.yml` / `-p`).
3. **Zero External Database Required:** Initial inventory, *udhaar* balances, and sample bills load from `src/data/staticStore.js` (`v3.2`) into browser `localStorage`, while server-side snapshots write to lightweight JSON files under `data/`.
4. **No Mandatory API Keys:** Container boot succeeds without a `.env` file or API keys; offline Tamil/English rules (`tryLocalFastPath`) handle billing, stock, and ledger commands locally.

---

### 2. Docker Templates & Repository Rules

The repository provides four coordinated container files. Follow these rules when modifying or deploying them:

| Template File | Purpose | Key Conditions & Rules |
|---|---|---|
| [`Dockerfile`](Dockerfile) | Multi-layer production build (`node:22-alpine`) | Installs production dependencies only (`npm ci --omit=dev`), copies `index.html`, `server.js`, `router.js`, `api/`, and `src/` (required for `/src/data/staticStore.js`), exposes port `3000`, and starts `node server.js`. |
| [`docker-compose.yml`](docker-compose.yml) | Single-command orchestrator | Defines service `kuraldesk-ai`, maps `3000:3000`, injects `PORT=3000`, `GROQ_API_KEY=${GROQ_API_KEY:-}`, `GEMINI_API_KEY=${GEMINI_API_KEY:-}` safely with empty defaults, and uses `restart: unless-stopped`. |
| [`.dockerignore`](.dockerignore) | Build-context filter & secret guard | Excludes `.env`, `.git`, `.vercel`, `node_modules`, `data/`, docs (`README.md`, `DEMO_SCRIPT.md`, `pitch-deck.*`), and `*.pdf` so secrets and host artifacts are **never baked into the image**. |
| [`.env.example`](.env.example) | Environment variable template | Documents optional `PORT`, `GROQ_API_KEY`, `GEMINI_API_KEY`, and `SARVAM_API_KEY`. Copy to `.env` locally; **never commit `.env` to Git**. |

> **Critical Rule on Secrets:** Because `.dockerignore` blocks `.env` at build time, pass keys strictly at **runtime** via `docker-compose.yml` environment interpolation, `--env-file .env`, or inside the UI at `/admin`.

---

### 3. Option A — Zero-Key Offline Quick Start (Recommended for Evaluation)

No `.env` file or API keys needed:

```bash
docker compose up --build
```

- **App URL:** [http://localhost:3000](http://localhost:3000)
- **Voice & AI Studio:** [http://localhost:3000/admin](http://localhost:3000/admin)
- **Expected Behavior:** The app boots on port `3000`, displays `Key Not Set • Offline Tamil` (or `Offline English`), and processes Tamil/Tanglish commands locally via the built-in offline parser + browser Web Speech synthesis.

To run detached in the background and view logs:

```bash
docker compose up --build -d
docker compose logs -f kuraldesk-ai
```

To stop and remove the container cleanly:

```bash
docker compose down
```

---

### 4. Option B — Cloud AI Mode (Groq + Gemini `.env` Setup)

For full `whisper-large-v3` speech transcription, **`gemini-3.8-flash` / `gemini-4-hydrogen`**, **`openai/gpt-oss-120b`** (`medium` reasoning), and Neural Tamil TTS:

1. **Create `.env` from the template** (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
   *(PowerShell on Windows: `Copy-Item .env.example .env`)*

2. **Fill in your keys inside `.env`:**
   ```env
   PORT=3000
   GROQ_API_KEY=gsk_your_groq_key_here
   GEMINI_API_KEY=AIzaSy_your_gemini_key_here
   SARVAM_API_KEY=
   ```
   - Get a free-tier Gemini key from [Google AI Studio](https://aistudio.google.com/apikey) (uses `gemini-3.8-flash` / `gemini-4-hydrogen`).
   - Get a Groq key from [Groq Console](https://console.groq.com/keys) (uses `whisper-large-v3` + `openai/gpt-oss-120b`).

3. **Start with Docker Compose** (automatically reads `.env` in the same folder):
   ```bash
   docker compose up --build -d
   ```

4. **Verify keys are loaded cleanly:**
   ```bash
   curl http://localhost:3000/api/health
   ```
   Expected JSON:
   ```json
   {
     "ok": true,
     "service": "KuralDesk AI",
     "hasServerKey": true,
     "hasGroqKey": true,
     "hasGeminiKey": true,
     "hasSarvamKey": false,
     "hasAudioSTT": true
   }
   ```

> **Runtime Key Alternative:** Even if you boot with zero keys (`docker compose up`), you can paste `gsk_...` or `AIzaSy...` anytime inside **http://localhost:3000/admin** without restarting the container.

---

### 5. Option C — Standalone Docker CLI (Without Compose) & Persistent Volume

If you prefer plain `docker build` / `docker run` and want server-side JSON logs (`data/store.json`, `data/conversations.json`) to persist across container rebuilds:

```bash
# 1. Build image
docker build -t kuraldesk-ai:latest .

# 2. Run zero-key offline mode with persistent data volume
docker run -d --name kuraldesk-ai \
  -p 3000:3000 \
  -v "$(pwd)/data:/app/data" \
  kuraldesk-ai:latest

# 3. OR run with .env Cloud AI keys + persistent volume
docker run -d --name kuraldesk-ai \
  --env-file .env \
  -p 3000:3000 \
  -v "$(pwd)/data:/app/data" \
  kuraldesk-ai:latest
```

*(PowerShell on Windows: replace `"$(pwd)/data:/app/data"` with `"${PWD}/data:/app/data"`.)*

---

### 6. Browser & Troubleshooting Rules for Docker Runs

- **Microphone Access Rule (`localhost` vs LAN IP):** Chrome/Edge allow `MediaRecorder` / microphone permissions only on **HTTPS** or **`http://localhost:3000`** (`127.0.0.1`). If testing from an Android phone over local Wi-Fi (`http://192.168.x.x:3000`), either tunnel via `ngrok http 3000` / Cloudflare Tunnel for HTTPS, or test on the deployed HTTPS URL.
- **Port `3000` Already in Use:** Change the left side of the port mapping in `docker-compose.yml` to `"3001:3000"` (keeping internal container `PORT=3000`) and visit `http://localhost:3001`.
- **Rebuilding After Code Changes:** Because `Dockerfile` copies application files at build time, always run `docker compose up --build` after pulling new commits so `index.html`, `router.js`, `api/`, and `src/` refresh inside the image.
- **Clearing Seeded Demo Data:** Open `/admin` and click **Reset Store** (or bump `version` in `src/data/staticStore.js` & `index.html`) to re-seed browser `localStorage`.

---

## Sample Tamil & Tanglish Voice Commands

- `"முருகன் 5 கிலோ பொன்னி அரிசி வாங்கிட்டான்"` — Cash sale + buyer, time & remaining stock reply
- `"முருகனுக்கு 5 கிலோ பொன்னி அரிசி, அரை கிலோ துவரம் பருப்பு கடன் எழுது"` — Multi-item *udhaar* bill
- `"சீரக சம்பா 50 கிலோ ஸ்டாக் ஏத்து"` — Restocks / creates new item in Tamil script at `100%` baseline
- `"கீரை 1 கட்டு மற்றும் சர்க்கரை 0.5 கிலோ ரொக்கம்"` — Fractional multi-item billing
- `"எல்லாத்தையும் மறந்துவிடு"` — Clean context & conversation reset without log clutter
- `"தப்பா எழுதிட்டேன்"` — Undo last transaction
- `"switch to gemini"` / `"switch to groq"` — Switch preferred LLM provider by voice

---

## Repository Structure

- `index.html` — Single-file PWA (`/` Annachi Voice UI + `/admin` Voice & AI Studio)
- `src/data/staticStore.js` — Pre-seeded zero-DB Kirana store ledger (`v3.2`, dynamic `baselineQty`)
- `server.js` — Unified Node.js + Express server on port `3000`
- `router.js` — Fast-timeout multi-provider LLM router (`openai/gpt-oss-120b` + `gemini-3.8-flash` / `gemini-4-hydrogen`)
- `api/agent.js` — Parallel audio STT preprocessor (`whisper-large-v3` + `gemini-3.8-flash` + optional `saaras:v4`)
- `api/parse.js` — Structured Tamil/Tanglish intent & `dbRecord` prompt + parser
- `api/tts.js` — Timeout-guarded Neural Tamil TTS (`msedge-tts`) with Google TTS fallback
- `api/conversation.js` — Voice-as-text conversation log (`data/conversations.json`)
- `api/health.js` — Key presence & STT capability diagnostics endpoint
- `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `.env.example` — Container templates
- `pitch-deck.md` & `pitch-deck.html` — 7-slide Pitch Deck
- `DEMO_SCRIPT.md` — 3-minute demo script
