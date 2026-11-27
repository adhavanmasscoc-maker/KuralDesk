# KuralDesk AI — 3-Minute YouTube Demo Script

**Target Duration:** 2 minutes 45 seconds (under the 3:00 limit)  
**Setup Before Recording:**
- Run `docker compose up --build` and open `http://localhost:3000` in Chrome (or open `index.html` directly).
- Use a phone-sized browser window (or mobile screen mirror) so the Giant Mic Orb and Swipe-Up Ledger look crisp.
- Keep your microphone ready (or use the one-tap demo chips as backup if your mic isn't picking up clearly).

---

## [0:00 – 0:30] The Hook & Problem
**Visual:** Show a quick split or hold a paper notebook / rice bag, then show `KuralDesk AI` on screen.  
**Narration (English/Tanglish):**
> "In Tamil Nadu alone, over 10 lakh *Annachi* (Kirana) shops handle hundreds of sales a day by hand. When both hands are busy weighing rice and packing dal, typing on an English POS app is impossible—so shopkeepers scribble on paper, forget *udhaar* credit, and lose track of stock.  
> Meet **KuralDesk AI**—a zero-typing, Tamil-first voice operating system where one spoken sentence finishes the entire bill."

---

## [0:30 – 1:05] Demo 1: Quick Stock Check (Voice-Only)
**Action:** Tap the big yellow Mic button (`பேசுங்க`).  
**Speak in Tamil:** `"பொன்னி அரிசி எவ்ளோ ஸ்டாக் இருக்கு?"` *(or tap the `📦 பொன்னி அரிசி ஸ்டாக்?` chip)*  
**Result on Screen:** KuralDesk AI replies aloud in Tamil: *"அண்ணாச்சி, பொன்னி அரிசி இப்போ 50 கிலோ இருப்பு இருக்கு. கிலோ 50 ரூபாய்."*  
**Narration:**
> "Zero English dashboards, zero typing. Annachi just asks in natural Tamil, and KuralDesk AI speaks the exact stock and price back."

---

## [1:05 – 1:45] Demo 2: Multi-Item Sale + Local Units + Udhaar Credit
**Action:** Tap the Mic button.  
**Speak in Tamil:** `"முருகனுக்கு 5 கிலோ பொன்னி அரிசி, அரை கிலோ துவரம் பருப்பு, ஒரு கட்டு கீரை கடன் எழுது"` *(or tap the `🧾 முருகன் கடன் பில்` chip)*  
**Result on Screen:** KuralDesk AI deducts 5 kg rice (50 → 45 kg), 0.5 kg dal (12 → 11.5 kg), 1 bunch keerai (20 → 19), calculates ₹335, logs it under Murugan's *udhaar*, and speaks confirmation in Tamil.  
**Narration:**
> "In one sentence, KuralDesk AI understood local Tamil units like *arai kilo* (0.5 kg) and *kattu*, deducted inventory, calculated the bill, and logged ₹335 credit under Murugan."

---

## [1:45 – 2:20] Demo 3: Restocking + Swipe-Up Live Ledger
**Action 1:** Tap the `➕ 20kg சர்க்கரை வரவு` chip (or speak `"20 கிலோ சர்க்கரை ஸ்டாக் வந்துருக்கு"`).  
**Action 2:** Swipe up (or click) the bottom drawer (`▲ கடை கணக்கு & ஸ்டாக்`).  
**Result on Screen:** Show Today's Sales, Total *Udhaar*, Live Stock (Ponni Rice now 45 kg, Sugar now 35 kg), and Recent Transactions updating in real time.  
**Action 3:** Tap `📊 இன்னைக்கு கணக்கு` to hear the end-of-day summary spoken aloud.

---

## [2:20 – 2:50] Architecture & Closing
**Visual:** Show the `Key Not Set • Offline Tamil` badge and `docker-compose.yml` in the repo.  
**Narration:**
> "KuralDesk AI boots with zero API keys using our deterministic Offline Tamil Slang Engine, and seamlessly upgrades to **Gemini 2.5 Flash** when a key is added in settings. Packaged with Docker Compose on port 3000, KuralDesk AI brings instant voice-first billing and stock visibility to 1.2 Crore+ Indian Kirana stores. Thank you!"
