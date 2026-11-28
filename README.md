# KuralDesk AI (குரல்டெஸ்க் AI)

**Voice-First Kirana & Maligai POS — Built for Scaler × Wispr Flow: India Runs on Voice Hackathon**

KuralDesk AI is an eyes-free, Tamil-first voice assistant for neighbourhood *Annachi* (Kirana/Maligai) shopkeepers. Instead of typing on small screens or navigating English POS menus, the shopkeeper speaks one natural Tamil or Tanglish sentence—and KuralDesk AI deducts inventory, logs *udhaar* (credit), calculates bills, and replies aloud in pure Tamil with the buyer's name, item, exact time, and remaining stock.

## Quick Start (Docker — One Command, Zero Keys Required)

Following Docker Compose Step 2 (`docker-compose.yml` exposes port `3000:3000` with no `.env` file required):

```bash
docker compose up --build
```

Open **http://localhost:3000** in Chrome/Edge (and **http://localhost:3000/admin** for the Voice & AI Control Studio).

- **Zero-Key Boot:** Starts immediately on port `3000` with no `.env` file, displaying `Key Not Set • Offline Tamil` and running on the built-in Offline Tamil Slang Engine.
- **Optional Cloud LLM Mode:** Set `GROQ_API_KEY` or `GEMINI_API_KEY` in environment variables (or `/admin`) for `router.js` multi-provider inference (`groq` default, voice-switchable via `"switch to gemini"` / `"switch to groq"`).

## Core Features
- **Minimal Counter UI + Dual Layout (`UI 1` | `UI 2`):** Giant Mic Orb, `🔴 Live` Always-Live auto-mic, compact `🔊`/`🔇` Mute toggle, and optional 64-bar radial audio visualizer (`UI 2`).
- **1-Second Voice Undo & 10s Undo Pill:** Say `"தப்பா எழுதிட்டேன்"` / `"கேன்சல் பண்ணு"` or tap the `↩ ரத்து` pill inside the reply card to revert the last entry immediately.
- **Multi-Turn Memory & Tamil Unit Normalization:** Handles follow-ups (`"10kg ஸ்டாக் வந்து இருக்கு"` → `"அரிசி"`), `அரை கிலோ` (`0.5`), `கால் கிலோ` (`0.25`), `முக்கால் கிலோ` (`0.75`), and `கட்டு` (`1`).
- **Voice UI Control & Swipe Ledger:** Say `"கணக்கு திற"` / `"க்ளோஸ் பண்றா"` to open/close the live ledger with WhatsApp *udhaar* reminders (`📲`), Voice Log (`💬`), and CSV export (`📥`).
- **`/admin` Voice & AI Studio:** Audition neural Tamil voices (`ta-IN-PallaviNeural`, `ta-IN-ValluvarNeural`) + browser voices, tune speed (`0.65x`–`1.35x`, default `0.90x`) and pitch, and customize shop persona.

## Sample Tamil & Tanglish Voice Commands
- `"முருகன் 5 கிலோ பொன்னி அரிசி வாங்கிட்டான்"` — Cash sale + buyer, time & remaining stock reply
- `"முருகனுக்கு 5 கிலோ பொன்னி அரிசி, அரை கிலோ துவரம் பருப்பு கடன் எழுது"` — Multi-item *udhaar* bill
- `"சரி 10kg ஸ்டாக் வந்து இருக்கு"` → `"அரிசி"` — Multi-turn restock
- `"தப்பா எழுதிட்டேன்"` — Undo last transaction
- `"கணக்கு திற"` / `"க்ளோஸ் பண்றா"` — Open / close ledger drawer by voice
- `"switch to gemini"` / `"switch to groq"` — Switch LLM provider by voice

## Repository Structure
- `index.html` — Single-file PWA (`/` Annachi Voice UI + `/admin` Voice Studio)
- `server.js` — Unified Node.js + Express server on port `3000`
- `router.js` — Multi-provider LLM router (Groq default + switchable Gemini)
- `api/parse.js` — Agentic Tamil/Tanglish intent & `dbRecord` parser
- `api/tts.js` — Variable-speed Neural Tamil TTS (`msedge-tts`) with fallback
- `api/conversation.js` — Full voice-as-text conversation log persisted in `data/conversations.json`
- `Dockerfile` & `docker-compose.yml` — One-command containerized boot on `3000:3000`
- `.env.example` — Optional `GROQ_API_KEY` and `GEMINI_API_KEY` placeholders
- `pitch-deck.md` & `pitch-deck.html` — 7-slide text-first Pitch Deck (print to PDF)
- `DEMO_SCRIPT.md` — 3-minute YouTube demo script
