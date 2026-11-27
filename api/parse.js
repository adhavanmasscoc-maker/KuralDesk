/**
 * Vercel Serverless Function: /api/parse
 * Fast, multi-turn Gemini 2.5 Flash parser (thinkingBudget: 0) with pendingContext memory.
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY || req.headers["x-gemini-key"];
  if (!apiKey) {
    return res.status(200).json({ ok: false, reason: "KEY_NOT_SET" });
  }

  const { spokenText, state, pendingContext } = req.body || {};
  if (!spokenText) {
    return res.status(400).json({ ok: false, reason: "MISSING_TEXT" });
  }

  const compactInv = Object.entries(state?.inventory || {}).map(([k, v]) => ({
    key: k, name: v.name, qty: v.qty, price: v.price
  }));

  const prompt = `You are KuralDesk AI, a fast Tamil Kirana shop assistant. Reply ONLY in pure Tamil Unicode script (தமிழ் எழுத்துக்கள்), NEVER English letters in "tamil_reply".
Items: ${JSON.stringify(compactInv)}
TodaySales: ${state?.todaySales || 0}, Udhaar: ${JSON.stringify(state?.udhaar || {})}
PendingContext: ${pendingContext ? JSON.stringify(pendingContext) : "null"}
UserSaid: "${spokenText}"

Aliases: அரிசி/rice/ரைஸ்/பொன்னி->ponni_rice, பருப்பு/dal/துவரம்->toor_dal, சர்க்கரை/சுகர்/sugar/சீனி->sugar, எண்ணெய்/oil/ஆயில்->oil, கீரை/keerai->keerai.
Units: அரை/arai=0.5, கால்/kaal=0.25, முக்கால்/mukaal=0.75, கட்டு/kattu=1.
Rules:
1. If PendingContext exists (e.g. asked which item arrived 10kg), merge UserSaid with PendingContext to complete the action and set needsFollowUp:false, pendingContext:null.
2. If an action is missing item or qty (e.g. "10kg stock arrived" with no item), set action:"FOLLOW_UP", needsFollowUp:true, pendingContext:{intent,qty,unit,question}, updates:[], sale_amount:0, and ask cleanly in Tamil.
3. If unintelligible/unrelated, set action:"UNKNOWN", needsFollowUp:true, pendingContext:null, and ask Annachi to repeat clearly in Tamil.
Return ONLY valid JSON:
{
  "action": "SALE"|"RESTOCK"|"STOCK_QUERY"|"STATS_QUERY"|"FOLLOW_UP"|"UNKNOWN",
  "updates": [{"key":"ponni_rice|toor_dal|sugar|keerai|oil","qty_delta":number,"new_price":number|null}],
  "sale_amount": number,
  "udhaar_customer": string|null,
  "tx_summary": string,
  "needsFollowUp": boolean,
  "pendingContext": object|null,
  "tamil_reply": string
}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            thinkingConfig: { thinkingBudget: 0 }
          }
        })
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      return res.status(200).json({ ok: false, reason: "GEMINI_API_ERROR", detail: errText });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = JSON.parse(rawText);
    return res.status(200).json({ ok: true, parsed });
  } catch (err) {
    return res.status(200).json({ ok: false, reason: "PARSE_ERROR", detail: err.message });
  }
}
