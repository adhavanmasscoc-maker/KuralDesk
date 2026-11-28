/**
 * Vercel Serverless Function / Express Handler: /api/transcribe
 * Silent MediaRecorder speech-to-text via Groq whisper-large-v3-turbo (eliminates Android Web Speech mic beeps).
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const body = req.body || {};
  const audioBase64 = (body.audioBase64 || "").toString().trim();
  const mimeType = (body.mimeType || "audio/webm").toString().split(";")[0].trim() || "audio/webm";
  const targetLang = body.targetLang === "en" ? "en" : "ta";
  const override = (body.apiKeyOverride || "").toString().trim();
  const groqKey = (override.startsWith("gsk_") ? override : "") || process.env.GROQ_API_KEY || "";

  if (!groqKey) {
    return res.status(200).json({ ok: false, reason: "GROQ_KEY_NOT_SET" });
  }
  if (!audioBase64) {
    return res.status(400).json({ ok: false, reason: "MISSING_AUDIO" });
  }

  try {
    const buffer = Buffer.from(audioBase64, "base64");
    const ext = mimeType.includes("mp4") ? "m4a"
              : mimeType.includes("ogg") ? "ogg"
              : mimeType.includes("wav") ? "wav"
              : "webm";

    const form = new FormData();
    form.append("file", new Blob([buffer], { type: mimeType }), `voice.${ext}`);
    form.append("model", "whisper-large-v3-turbo");
    form.append("language", targetLang);
    form.append(
      "prompt",
      targetLang === "en"
        ? "KuralDesk kirana shop: Ponni rice, toor dal, sugar, keerai, cooking oil, Murugan, Selvam, udhaar, kadan, stock, kanakku, cash bill."
        : "அண்ணாச்சி கடை: பொன்னி அரிசி, துவரம் பருப்பு, சர்க்கரை, கீரை, சமையல் எண்ணெய், முருகன், செல்வம், கடன், உதார், ஸ்டாக், கணக்கு, முகப்பு, ரத்து."
    );
    form.append("temperature", "0");

    const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${groqKey}`
      },
      body: form
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(200).json({ ok: false, error: data?.error?.message || `Groq Whisper HTTP ${response.status}` });
    }

    const text = (data.text || "").toString().trim();
    return res.status(200).json({ ok: Boolean(text), text });
  } catch (err) {
    return res.status(200).json({ ok: false, error: err.message });
  }
}
