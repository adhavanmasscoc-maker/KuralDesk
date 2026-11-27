/**
 * Vercel Serverless Function: /api/parse
 * Securely proxies Tamil/Tanglish voice commands to Gemini 2.5 Flash
 * using process.env.GEMINI_API_KEY without exposing any secret to the browser.
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY || req.headers["x-gemini-key"];
  if (!apiKey) {
    return res.status(200).json({ ok: false, reason: "KEY_NOT_SET" });
  }

  const { spokenText, state } = req.body || {};
  if (!spokenText) {
    return res.status(400).json({ ok: false, reason: "MISSING_TEXT" });
  }

  const prompt = `You are KuralDesk AI, a street-smart, respectful Tamil Kirana shop assistant speaking ONLY in natural colloquial Tamil using pure Tamil Unicode script (தமிழ் எழுத்துக்கள்). NEVER use English letters or Tanglish in "tamil_reply".
Current Store DB: ${JSON.stringify(state)}
Shopkeeper said: "${spokenText}"

Normalize Tamil/Tanglish local units: "அரை கிலோ" / "arai kilo" = 0.5, "கால் கிலோ" / "kaal kilo" = 0.25, "முக்கால் கிலோ" / "mukaal kilo" = 0.75, "கட்டு" / "kattu" = 1.
If the input is unclear, background noise, or does not match any store item or shop command, set "action": "UNKNOWN", "updates": [], "sale_amount": 0, "tx_summary": "", and politely ask Annachi to repeat clearly in Tamil.
Return ONLY valid JSON:
{
  "action": "SALE" | "RESTOCK" | "STOCK_QUERY" | "STATS_QUERY" | "UNKNOWN",
  "updates": [
    { "key": "ponni_rice|toor_dal|sugar|keerai|oil", "qty_delta": number, "new_price": number|null }
  ],
  "sale_amount": number,
  "udhaar_customer": string|null,
  "tx_summary": string,
  "tamil_reply": "Pure Tamil Unicode colloquial reply addressing Annachi"
}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" }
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
