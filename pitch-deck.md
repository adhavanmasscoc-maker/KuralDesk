# KuralDesk AI — Hackathon Pitch Deck (Text-First)

> **Note for Evaluators:** This deck is intentionally text-first, presenting clear facts across all 4 evaluation lenses: specific high-frequency bottleneck, target users & scale, voice-first advantage, breaking current *jugaad*, and Day-3 retention mitigation.

---

## Slide 1: KuralDesk AI — Zero-Screen Tamil Voice OS for Kirana Shops
- **Product:** KuralDesk AI (குரல்டெஸ்க் AI)
- **Track:** Small Business (Scaler × Wispr Flow: India Runs on Voice Hackathon)
- **One-Line Summary:** A zero-typing, Tamil-first voice assistant that lets neighbourhood *Annachi* (Kirana/Maligai) shopkeepers record sales, deduct stock, log *udhaar* (credit), and undo mistakes in one spoken sentence.
- **Core Promise:** One spoken sentence → instant bill, stock update, credit entry, and pure Tamil voice confirmation (buyer name, item/qty, exact time, and remaining stock).

---

## Slide 2: The Problem & Current Jugaad — Why Kirana Counters Fail
- **Specific High-Frequency Bottleneck:** Neighbourhood Kirana / Maligai (*Annachi*) shop owners and counter helpers serve 2–3 customers simultaneously at crowded counters across 50–200+ transactions every single day.
- **Current Jugaad & Failure Points:**
  1. **Hands Are Occupied:** Weighing rice, packing dal, and handling cash leaves no free hands to type item names on small phone screens or navigate English POS menus.
  2. **Paper Slips & Mental Math:** Prices are scribbled on scrap paper or kept in memory during rush hours—causing billing errors and 30–60 minutes of manual nightly tallying.
  3. **Forgotten Udhaar (Credit):** Verbal credit entries are missed during rush hours, causing direct revenue leakage.
  4. **Zero Stock Visibility:** Shopkeepers discover stockouts only when a customer asks and walks away.

---

## Slide 3: The Solution — Why Voice & Why Now
- **Why Voice Replaces the Keypad:** Speaking at ~150 WPM is ~3–4x faster than typing (~50 WPM) on a counter phone and naturally supports code-mixed Tamil, Tanglish, and local units (*arai kilo*, *kaal kilo*, *kattu*).
- **End-to-End Voice Loop (No Menus, No Typing):**
  1. **Cash or Udhaar Sale:** *"முருகன் 5 கிலோ பொன்னி அரிசி வாங்கிட்டான்"* → Deducts 5 kg rice, logs ₹250 sale with timestamp, and speaks buyer name, item, exact time, and remaining stock (`45 kg`) aloud in Tamil.
  2. **Restocking with Multi-Turn Memory:** *"10kg ஸ்டாக் வந்து இருக்கு"* → AI asks *"எந்தப் பொருள் வந்தது?"* → Shopkeeper replies *"அரிசி"* → Adds +10 kg Ponni Rice.
  3. **Voice UI Control & Swipe Ledger:** Say *"கணக்கு திற"* / *"க்ளோஸ் பண்றா"* to open/close the live ledger, or swipe up anytime for KPIs, WhatsApp *udhaar* reminders (`📲`), and CSV export.

---

## Slide 4: Who It Is For — Target Users & Market Scale
- **Primary Users:** Independent Kirana / Maligai shop owners (*Annachi* stores) and counter helpers across Tamil Nadu and India who prefer speaking Tamil or Tanglish over reading English software.
- **Market Size:**
  - **India TAM:** ~1.2 to 1.3 Crore (12–13 Million) neighbourhood Kirana stores nationwide, handling 80%+ of India's grocery retail volume.
  - **Tamil Nadu Beachhead:** 10+ Lakh (1+ Million) Maligai / Annachi shops across urban, semi-urban, and rural districts.
  - **Daily Frequency:** 50–200+ transactions per shop per day, repeating the same billing, stock, and *udhaar* pain tens of millions of times daily.

---

## Slide 5: Risks & Day-3 Retention Mitigation (Solving the Motivation Trap)
- **Core Risk (Day-3 Abandonment):** Kirana counters operate in 80+ dB noisy environments. If speech recognition mishears *"5 kg"* as *"10 kg"* during a rush and forces the shopkeeper to open menus and edit numbers manually, they abandon the app and go back to paper within 3 days.
- **How KuralDesk AI Solves Retention:**
  1. **Zero-Touch 1-Second Voice Undo (`"தப்பா எழுதிட்டேன்"`):** Shopkeepers revert any mistaken bill, stock update, or *udhaar* entry immediately by voice—plus a 10-second `↩ ரத்து` pill inside the reply card.
  2. **Domain-Tuned Tamil Slang & Unit Priors:** Maps colloquial units (*arai kilo* = 0.5, *kaal kilo* = 0.25, *kattu* = 1) and phonetic aliases (*arisi* / *rice* / *ரைஸ்*) against each shop's active catalog.
  3. **Calm `0.90x` Tamil Neural Voice + Mute Toggle (`🔇`):** Numbers are converted to pure Tamil words before TTS so counters hear totals clearly without robotic English accents—or mute during rush hours.
  4. **Day-1 Evening Payoff:** Instant daily sales & *udhaar* summary saves 30+ minutes at closing time on the very first night.

---

## Slide 6: Technical Architecture & One-Command Docker Build
- **Unified Stack (`server.js` on Port `3000`):** Express server serving the single-file PWA (`index.html`), `/admin` Voice Studio, `/api/parse`, `/api/tts`, `/api/conversation`, and `/api/state`.
- **Multi-Provider LLM Router (`router.js`):** Low-latency Groq (`openai/gpt-oss-120b` with `reasoning_effort: "low"`) + voice-switchable Gemini Flash (`"switch to gemini"`), 6-turn sliding `chatHistory`, 20s `pendingContext` TTL, and a built-in Offline Tamil Slang Engine when no API keys are present.
- **Neural Tamil Voice (`/api/tts`):** `msedge-tts` (`ta-IN-PallaviNeural` / `ta-IN-ValluvarNeural`) with `0.90x` default speed, `/admin` voice/pitch/persona controls, and audio Blob caching.
- **Persistence:** JSON DB (`data/conversations.json` + `data/store.json`) synced with browser `localStorage`.
- **Docker Evaluation:** Runs with `docker compose up --build` on port `3000` with zero `.env` file or secret keys required.

---

## Slide 7: Impact & Scale Roadmap
- **Round 2 Prototype Delivered:** Working voice-first Tamil Kirana POS, live stock & *udhaar* ledger, 1-second Voice Undo, `/admin` Voice Studio, WhatsApp *udhaar* reminders, CSV export, and Dockerized single-command boot.
- **Finale & Scale Roadmap:**
  - Groq `whisper-large-v3-turbo` raw audio capture for 85+ dB roadside noise.
  - Automated WhatsApp supplier restock alerts and customer payment links.
  - Pan-India expansion across Hindi, Hinglish, Telugu, Kannada, and Malayalam Kirana networks.
