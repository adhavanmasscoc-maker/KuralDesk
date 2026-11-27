# KuralDesk AI (குரல்டெஸ்க் AI)

**Voice-First Kirana & Maligai POS — Built for Scaler × Wispr Flow: India Runs on Voice Hackathon**

KuralDesk AI is an eyes-free, Tamil-first voice assistant for neighbourhood *Annachi* (Kirana/Maligai) shopkeepers. Instead of typing on small screens or navigating English POS menus, the shopkeeper speaks one natural Tamil or Tanglish sentence—and KuralDesk AI deducts inventory, logs *udhaar* (credit), calculates bills, and replies aloud in colloquial Tamil.

## Quick Start (Docker — One Command, Zero Keys Required)

Following Docker Compose Step 2 (`docker-compose.yml` exposes port `3000:3000` with no `.env` file required):

```bash
docker compose up --build
```

Open **http://localhost:3000** in Chrome/Edge.

- **Zero-Key Boot:** Starts immediately in **Offline Tamil Slang Engine** mode (`Key Not Set • Offline Tamil` badge visible in the header).
- **Optional Gemini 2.5 Flash Mode:** Click the `⚙️` icon or status badge to paste a `GEMINI_API_KEY` for cloud multimodal Tamil/Tanglish parsing.

## Core Features
- **Giant Mic Orb UI:** Zero-clutter counter interface designed for wet/busy hands.
- **Tamil Local Unit Normalization:** Understands `அரை கிலோ` (`0.5 kg`), `கால் கிலோ` (`0.25 kg`), `முக்கால் கிலோ` (`0.75 kg`), and `கட்டு` (`1 bunch`).
- **Swipe-Up Live Ledger:** Swipe up the bottom drawer to inspect Today's Sales, Total *Udhaar*, Live Stock with low-stock alerts, and recent transactions.
- **Tamil Voice Reply (TTS):** Speaks confirmations aloud in `ta-IN`.

## Repository Files
- `index.html` — Single-file PWA (UI, Web Speech API STT/TTS, Gemini 2.5 Flash + Offline Tamil Slang MCP Engine, Swipe Ledger)
- `Dockerfile` — Lightweight `python:3.12-alpine` static server on port `3000`
- `docker-compose.yml` — Exposes `3000:3000`
- `.env.example` — Optional `GEMINI_API_KEY` placeholder
- `pitch-deck.md` & `pitch-deck.html` — Text-first Pitch Deck (print-ready to PDF)
- `DEMO_SCRIPT.md` — 3-minute YouTube demo video script
