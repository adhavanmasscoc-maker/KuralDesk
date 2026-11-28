# KuralDesk AI — 3-Minute YouTube Demo Script

**Target Duration:** 2 minutes 45 seconds (under the 3:00 limit)  
**Setup Before Recording:**
- Open `https://kuraldesk-ai.vercel.app` (or `http://localhost:3000` via `docker compose up --build`).
- In `/admin`, verify Neural Tamil TTS is set to `ta-IN-PallaviNeural` or `ta-IN-ValluvarNeural` at `0.90x` speed.

---

## [0:00 – 0:30] The Problem & Current Jugaad
**Visual:** Show a handwritten paper *kadan* notebook, then show `KuralDesk AI` on screen.  
**Narration:**
> "Over 10 lakh *Annachi* shops in Tamil Nadu handle 50 to 200 sales a day by hand. With both hands busy weighing rice and handling cash, shopkeepers reject English POS apps and fall back to paper slips—leading to miscalculated bills, forgotten *udhaar*, and blind stockouts.  
> Meet **KuralDesk AI**—a zero-typing, Tamil-first voice operating system."

---

## [0:30 – 1:35] Live Voice Billing, Multi-Turn Memory & 1-Second Voice Undo
1. **Cash Sale with Buyer, Time & Remaining Stock:**  
   Speak: `"முருகன் 5 கிலோ பொன்னி அரிசி வாங்கிட்டான்"`  
   *Result:* AI deducts 5 kg rice, logs ₹250, and replies aloud in pure Tamil with buyer name (*முருகன்*), item, exact time, and remaining stock (`45 கிலோ மிச்சம் இருக்கு`).
2. **Multi-Turn Follow-Up (`pendingContext`):**  
   Speak: `"சரி 10kg ஸ்டாக் வந்து இருக்கு"` → AI asks *"எந்த பொருள் வந்தது?"* → Auto-mic opens → Reply `"அரிசி"` → AI adds +10 kg Ponni Rice.
3. **1-Second Voice Undo (Solving Day-3 Retention):**  
   Tap or say `"தப்பா எழுதிட்டேன்"` (or tap the **10-second `↩ ரத்து` pill** inside the reply card) → Instantly reverses the last entry and restores stock.

---

## [1:35 – 2:15] Voice UI Control & Swipe-Up Live Ledger
1. **Voice Drawer Control:** Say `"கணக்கு திற"` to open the live ledger by voice, show KPIs, Live Stock, WhatsApp *Udhaar* reminder (`📲`), Voice Log (`💬`), and CSV export (`📥`), then say `"க்ளோஸ் பண்றா"` to close it by voice.
2. **Dual UI & Mute:** Toggle `🔇` Mute for rush-hour silent billing and switch between `UI 1` and `UI 2` (64-bar live audio visualizer).

---

## [2:15 – 2:50] `/admin` Voice Studio & Docker Zero-Key Proof
**Visual:** Open `/admin` briefly to show speaker selection & `0.90x` speed demo, then show `docker compose up` running on `http://localhost:3000` with zero `.env` keys.  
**Narration:**
> "KuralDesk AI uses a fast multi-provider LLM router (`router.js` with Groq + voice-switchable Gemini), calm `0.90x` neural Tamil TTS tunable in `/admin`, and boots with zero secret keys in Docker on port 3000. Thank you!"
