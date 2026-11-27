# KuralDesk AI — Hackathon Pitch Deck (Text-First)

> **Note for Evaluators:** This deck is intentionally text-first, presenting clear facts, problem/solution mechanics, target user numbers, and architecture.

---

## Slide 1: KuralDesk AI — Voice-First Operating System for Kirana Shops
- **Product:** KuralDesk AI (குரல்டெஸ்க் AI)
- **Track:** Small Business (Scaler × Wispr Flow: India Runs on Voice Hackathon)
- **One-Line Summary:** A zero-typing, Tamil-first voice assistant that lets neighbourhood Kirana (*Annachi*) shopkeepers manage billing, stock inventory, and *udhaar* (credit) using a single spoken sentence.
- **Core Promise:** One spoken sentence → one finished bill, updated stock, and logged credit, with spoken Tamil confirmation.

---

## Slide 2: The Problem — Why Kirana Shops Lose Time, Money, and Stock Visibility
- **Who has the problem:** Neighbourhood Kirana / Maligai (*Annachi*) shopkeepers and their counter helpers who serve 2–3 customers simultaneously at crowded, noisy counters.
- **What goes wrong every day:**
  1. **Hands are occupied:** Shopkeepers weigh rice, pack dal, and handle cash with wet or dusty hands—making typing on small phone screens or navigating English POS menus slower than the sale itself.
  2. **Manual paper slips fail:** Prices are scribbled on scrap paper or kept in memory during rush hours. Bills get miscalculated.
  3. **Forgotten Udhaar (Credit):** Credit entries are missed or lost when not written down immediately, causing direct revenue leakage.
  4. **Zero Stock Visibility:** Shopkeepers do not know what is left on the shelf until an item runs out and a customer walks away.
- **Why existing POS apps fail:** They add a mic button onto a complex English dashboard. Shopkeepers reject them and fall back to paper notebooks.

---

## Slide 3: The Solution — KuralDesk AI (Eyes-Free Voice Replacement)
- **How KuralDesk AI solves it:** Voice is not an add-on feature; it replaces the keypad and English dashboard entirely.
- **Zero-Learning-Curve Workflow:**
  1. **Restocking:** Shopkeeper says *"20 கிலோ சர்க்கரை ஸ்டாக் வந்துருக்கு, கிலோ 42 ரூபாய்"* → KuralDesk AI adds 20 kg sugar and updates the unit rate.
  2. **Multi-Item Sale + Udhaar:** Shopkeeper says *"முருகனுக்கு 5 கிலோ பொன்னி அரிசி, அரை கிலோ துவரம் பருப்பு, ஒரு கட்டு கீரை கடன் எழுது"* → KuralDesk AI normalizes local Tamil units (`அரை கிலோ` = 0.5 kg, `கட்டு` = 1), deducts stock, calculates the total bill, and logs credit under Murugan.
  3. **Instant Stock & Daily Summary:** Shopkeeper asks *"பொன்னி அரிசி எவ்ளோ ஸ்டாக் இருக்கு?"* or *"இன்னைக்கு மொத்த வியாபாரம் எவ்ளோ?"* → KuralDesk AI replies aloud in natural colloquial Tamil (`ta-IN` TTS) and flags low-stock items.
- **Swipe-Up Ledger:** A clean, hidden-by-default swipe-up drawer lets the owner or auditor inspect Today's Sales, Total *Udhaar*, Live Stock, and recent transactions whenever needed.

---

## Slide 4: Who It Is For — Target Users & Market Scale
- **Primary Users:** Independent Kirana / Maligai shop owners (*Annachi* stores) and counter helpers across Tamil Nadu and India who prefer speaking Tamil, Tanglish, Hindi, or Hinglish over reading English software.
- **How Many of Them There Could Be:**
  - **India Total Addressable Market:** ~12 to 13 million (1.2–1.3 Crore) neighbourhood Kirana stores nationwide, handling ~80%+ of India's grocery retail volume.
  - **Tamil Nadu Initial Wedge:** Over 10 lakh (1+ million) Maligai / Annachi shops across urban, semi-urban, and rural districts.
  - **Transaction Frequency:** Each shop processes 50 to 200+ transactions daily, meaning the same billing, stock, and *udhaar* pain repeats tens of millions of times every single day.

---

## Slide 5: Technical Architecture & Prototype Highlights
- **Frontend (Zero-Bloat PWA):** High-contrast, single-screen Giant Mic Orb + Swipe-Up Statistical Drawer (`index.html`), requiring zero training.
- **Hybrid Voice & NLP Engine:**
  - **Speech Input:** Web Speech API (`ta-IN`) for zero-latency browser transcription.
  - **Intent & Unit Engine:** Gemini 2.5 Flash (structured JSON tool-calling) when an API key is provided, paired with a **deterministic Offline Tamil/Tanglish Slang Engine** so the app works 100% offline with zero secret keys.
  - **Local Unit Normalization:** Maps colloquial units (`arai kilo`, `kaal kilo`, `mukaal kilo`, `kattu`) to exact numeric deductions.
  - **Voice Output:** `ta-IN` Speech Synthesis speaks confirmations aloud so the shopkeeper never has to look at the screen.
- **Deployment:** Containerized with `Dockerfile` + `docker-compose.yml` on port `3000:3000` for one-command launch (`docker compose up`).

---

## Slide 6: Roadmap & Business Impact
- **Hackathon Prototype (Today):** Working voice-first Tamil POS, live stock & *udhaar* state, offline fallback, Dockerized single-command deployment.
- **Next Milestones (Finale & Production):**
  - WhatsApp *Udhaar* reminder integration for customers.
  - Multi-language support (Hindi, Hinglish, Telugu, Kannada) using Gemini Multimodal Audio for noisy shop environments.
  - Automated low-stock wholesale reorder alerts.
- **Impact:** Saves 60–90 minutes of manual nightly tallying per shop, eliminates forgotten *udhaar* leakage, and brings digital inventory visibility to 1.2 Crore+ small shopkeepers without requiring English literacy or new hardware.
