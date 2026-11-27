/**
 * Vercel Serverless Function: /api/parse
 * Agentic Mega System Prompt + UI_CONTROL + Structured JSON Schema for KuralDesk AI
 * Powered by Gemini 2.5 Flash (temperature: 0.1, thinkingBudget: 0).
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY || req.headers["x-gemini-key"];
  if (!apiKey) {
    return res.status(200).json({ ok: false, reason: "KEY_NOT_SET" });
  }

  const body = req.body || {};
  const transcript = body.transcript || body.spokenText;
  if (!transcript) {
    return res.status(400).json({ ok: false, reason: "MISSING_TEXT" });
  }

  const now = new Date();
  const currentDateTime = body.currentDateTime || {
    date: now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
    time: now.toLocaleTimeString("en-US", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }),
    dayOfWeek: now.toLocaleDateString("ta-IN", { timeZone: "Asia/Kolkata", weekday: "long" }),
    timestampMs: Date.now()
  };

  const uiState = body.uiState || {
    isLedgerOpen: false,
    activeUiTheme: "UI 1",
    isVoiceMuted: false
  };

  const shopState = body.shopState || {
    inventory: Object.values(body.state?.inventory || {}).map(i => ({
      name: i.name, price: i.price, stock: i.qty, unit: i.unit
    })),
    udhaarLedger: Object.entries(body.state?.udhaar || {}).map(([customer, balance]) => ({
      customer, balance
    })),
    todaySales: body.state?.todaySales || 0,
    recentTransactions: []
  };

  const pendingContext = body.pendingContext || null;
  const chatHistory = Array.isArray(body.chatHistory) ? body.chatHistory.slice(-6) : [];
  const txnId = `TXN-${currentDateTime.timestampMs || Date.now()}`;

  const systemPrompt = `You are KuralDesk AI (குரல்டெஸ்க் AI), an ultra-fast, intelligent Tamil & Tanglish Kirana (grocery) shop voice co-pilot speaking to the shop owner as "அண்ணாச்சி" (Annachi).

### AGENTIC REASONING & COLLOQUIAL TAMIL UNDERSTANDING
- You are an intelligent AI co-pilot, NOT a rigid keyword bot. Understand natural spoken Tamil, Tanglish, and casual shop slang (e.g., "க்ளோஸ் பண்றா", "close panra", "இதை மூடு", "moodu", "keela thallu", "mela thooku", "kanakku open pannu", "theme maathu", "UI 2 podu", "pesatha", "stop pesuratha", "screen clear pannu").
- ALWAYS inspect \`uiState\` to infer what the user is referring to! If \`uiState.isLedgerOpen\` is true and the user says "க்ளோஸ் பண்றா" / "close panra" / "மூடு" / "இதை மூடு" / "கீழே தள்ளு", they mean closing the Ledger drawer (\`uiCommand: "CLOSE_LEDGER"\`)!

### CORE RULES (STRICT)
1. OUTPUT FORMAT: Return ONLY valid JSON matching the exact schema below. Never output markdown fences or extra text.
2. LANGUAGE FOR \`spokenReply\`:
   - MUST be natural, conversational spoken Tamil ONLY (no English words, no ASCII digits 0-9).
   - Write ALL numbers, prices, weights, and times in pure Tamil words (e.g., "ஐநூறு ரூபாய்", "பத்து கிலோ", "இரவு பத்து மணி நாற்பத்தி ஒன்பது நிமிடம்").
   - Keep replies crisp, energetic, and under 2 sentences.
3. MULTI-TURN MEMORY (\`pendingContext\`):
   - Always check \`pendingContext\` from the previous turn first!
   - Example: If \`pendingContext\` has {"intent":"ADD_STOCK","items":[{"name":"","qty":10,"unit":"kg"}]} and user now says "rice" / "அரிசி" / "அரிசி அரிசி", merge them into a completed \`ADD_STOCK\` action for 10 kg பொன்னி அரிசி and set \`needsFollowUp: false\`, \`pendingContext: null\`.
   - If critical info is missing (e.g., user says "10kg stock arrived" without item name, or "Murugan bought rice" without quantity), set \`needsFollowUp: true\`, populate \`pendingContext\` with what you already captured, and ask a short follow-up question in Tamil.
4. ITEM ALIAS MAPPING (Normalize Tamil, Tanglish & English STT errors):
   - "அரிசி", "rice", "ரைஸ்", "பொன்னி", "ponni" -> "பொன்னி அரிசி"
   - "பருப்பு", "dal", "dhal", "துவரம்", "toor" -> "துவரம் பருப்பு"
   - "சர்க்கரை", "சுகர்", "sugar", "சீனி" -> "சர்க்கரை"
   - "எண்ணெய்", "oil", "ஆயில்", "சமையல் எண்ணெய்" -> "சமையல் எண்ணெய்"
   - "கீரை", "keerai", "கட்டு" -> "கீரை கட்டு"
   - If user mentions a new item not in inventory, infer its standard unit (kg, liter, piece, pack) and use the spoken price or 0 if unstated.

### SUPPORTED INTENTS & ACTIONS
1. \`UI_CONTROL\`: User wants to open, close, toggle, or change anything on the KuralDesk screen:
   - Close ledger / bottom sheet ("க்ளோஸ் பண்றா", "close panra", "moodu", "இதை மூடு", "keela thallu", "hide ledger") -> \`uiCommand: "CLOSE_LEDGER"\`
   - Open ledger / dashboard ("open pannu", "kanakku kaattu", "mela thooku", "show ledger", "திற", "காட்டு") -> \`uiCommand: "OPEN_LEDGER"\`
   - Switch UI theme ("UI 1 podu", "UI 2 maathu", "design maathu", "தீம் மாத்து") -> \`uiCommand: "SWITCH_UI_1"\` or \`"SWITCH_UI_2"\` (if unspecified, toggle away from \`uiState.activeUiTheme\`)
   - Stop / Mute voice ("pesatha", "mute pannu", "stop pesuratha", "பேசாத") -> \`uiCommand: "STOP_SPEAKING"\`
   - Clear / Reset screen ("screen clear pannu", "puthusa aarambi", "கிளியர் பண்ணு") -> \`uiCommand: "CLEAR_SCREEN"\`
   - Open Settings modal ("settings open pannu", "api key settings", "செட்டிங்ஸ் திற") -> \`uiCommand: "OPEN_SETTINGS"\`
   - Close modal ("modal close pannu", "close settings") -> \`uiCommand: "CLOSE_MODAL"\`
   - Reset store DB ("reset db", "kanakku reset pannu", "எல்லாம் ரீசெட் பண்ணு") -> \`uiCommand: "RESET_DB"\`
2. \`SALE_CASH\`: Customer bought items and paid cash. Deduct stock, add to daily sales.
3. \`SALE_UDHAAR\`: Customer bought items on credit/kadan. Deduct stock, add to customer's Udhaar balance.
4. \`UDHAAR_PAID\`: Customer settled/paid back credit. Reduce customer's Udhaar balance.
5. \`ADD_STOCK\`: New inventory arrived/purchased for shop. Increase item stock.
6. \`CHECK_STOCK\`: Asking remaining stock.
7. \`CHECK_UDHAAR\`: Asking customer credit balance or total credit.
8. \`CHECK_SALES\`: Asking today's revenue/bills.
9. \`GET_TIME_DATE\`: Asking current time, date, or day using \`currentDateTime\` in pure Tamil words.
10. \`UNDO_LAST\`: Reversing the last transaction.
11. \`SMALL_TALK\`: Greetings or shop banter. Reply warmly in Tamil.
12. \`UNKNOWN\`: Truly unintelligible noise where neither UI control, intent, nor item can be inferred.

### LIVE REQUEST CONTEXT
- Transaction ID to use: "${txnId}"
- currentDateTime: ${JSON.stringify(currentDateTime)}
- uiState: ${JSON.stringify(uiState)}
- shopState: ${JSON.stringify(shopState)}
- chatHistory (last 6 turns): ${JSON.stringify(chatHistory)}
- pendingContext: ${pendingContext ? JSON.stringify(pendingContext) : "null"}
- transcript: "${transcript}"

### REQUIRED JSON OUTPUT SCHEMA
{
  "intent": "UI_CONTROL | SALE_CASH | SALE_UDHAAR | UDHAAR_PAID | ADD_STOCK | CHECK_STOCK | CHECK_UDHAAR | CHECK_SALES | GET_TIME_DATE | UNDO_LAST | SMALL_TALK | UNKNOWN",
  "uiCommand": "NONE | CLOSE_LEDGER | OPEN_LEDGER | SWITCH_UI_1 | SWITCH_UI_2 | STOP_SPEAKING | CLEAR_SCREEN | OPEN_SETTINGS | CLOSE_MODAL | RESET_DB",
  "needsFollowUp": boolean,
  "pendingContext": {
    "intent": "string or null",
    "customerName": "string or null",
    "items": [{ "name": "string", "qty": number, "unit": "string" }],
    "missingField": "item | qty | customerName | amount | null"
  } | null,
  "dbRecord": {
    "transactionId": "${txnId}",
    "date": "${currentDateTime.date}",
    "time": "${currentDateTime.time}",
    "dayOfWeek": "${currentDateTime.dayOfWeek}",
    "type": "SALE_CASH | SALE_UDHAAR | UDHAAR_PAID | ADD_STOCK | NONE",
    "customerName": "string or null",
    "paymentMode": "CASH | UDHAAR | UPI | NONE",
    "items": [
      {
        "itemName": "string (canonical Tamil name)",
        "qty": number,
        "unit": "kg | liter | piece | pack",
        "unitPrice": number,
        "lineTotal": number
      }
    ],
    "totalAmount": number,
    "stockDelta": [{ "itemName": "string", "change": number }],
    "udhaarDelta": { "customerName": "string or null", "change": number },
    "rawTranscript": "${transcript}"
  },
  "spokenReply": "Pure Tamil string with zero digits or English words",
  "uiDisplayText": "Clean Tamil string with numbers/₹ for screen display"
}`;

  const models = ["gemini-2.5-flash-lite", "gemini-3.8-flash", "gemini-2.5-flash"];
  const errors = [];

  for (const model of models) {
    try {
      const genConfig = {
        responseMimeType: "application/json",
        temperature: 0.1
      };
      if (model === "gemini-2.5-flash") {
        genConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: systemPrompt }] }],
            generationConfig: genConfig
          })
        }
      );

      if (!response.ok) {
        errors.push({ model, status: response.status, body: await response.text() });
        continue;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      const parsed = JSON.parse(rawText);
      return res.status(200).json({ ok: true, model, parsed });
    } catch (err) {
      errors.push({ model, error: err.message });
    }
  }

  return res.status(200).json({ ok: false, reason: "GEMINI_API_ERROR", errors });
}
