import { routeAIRequest, DEFAULT_PROVIDER } from "../router.js";
import { buildSystemPrompt } from "./parse.js";

const KIRANA_STT_PROMPT =
  "Kirana maligai shop Tamil and Tanglish billing: பொன்னி அரிசி ponni arisi, துவரம் பருப்பு thuvaram paruppu, சர்க்கரை sakkarai, செவ்வாழை sevvazhai, மேகி maggi packet, கடன் kadan udhaar, ரொக்கம் cash, ஜிபே gpay, அரை கிலோ arai kilo, கால் கிலோ kaal kilo, இருநூறு ரூபாய் 200 rubai, முருகன் Murugan, செல்வம் Selvam, அருள்நிதி Arulnithi.";

function buildAudioFileBlob(audioBase64, mimeType) {
  const cleanMime = (mimeType || "audio/webm").split(";")[0].trim() || "audio/webm";
  const ext = cleanMime.includes("mp4") ? "m4a"
            : cleanMime.includes("ogg") ? "ogg"
            : cleanMime.includes("wav") ? "wav"
            : "webm";
  return {
    blob: new Blob([Buffer.from(audioBase64, "base64")], { type: cleanMime }),
    filename: `voice.${ext}`
  };
}

async function transcribeWithSarvam({ audioBase64, mimeType, targetLang, apiKey }) {
  const { blob, filename } = buildAudioFileBlob(audioBase64, mimeType);
  const form = new FormData();
  form.append("file", blob, filename);
  form.append("model", "saaras:v4");
  form.append("mode", "codemix");
  form.append("language_code", targetLang === "en" ? "en-IN" : "ta-IN");

  const res = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": apiKey },
    body: form
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || data?.message || `Sarvam STT HTTP ${res.status}`);
  return (data.transcript || data.text || "").toString().trim();
}

async function transcribeWithGroqWhisper({ audioBase64, mimeType, targetLang, apiKey }) {
  const { blob, filename } = buildAudioFileBlob(audioBase64, mimeType);
  const form = new FormData();
  form.append("file", blob, filename);
  form.append("model", "whisper-large-v3");
  form.append("language", targetLang === "en" ? "en" : "ta");
  form.append("prompt", KIRANA_STT_PROMPT);
  form.append("temperature", "0");

  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `Groq Whisper HTTP ${res.status}`);
  return (data.text || "").toString().trim();
}

/**
 * Dedicated STT -> LLM Pipeline (/api/agent):
 * 1) Converts audio to clean Tamil/Tanglish text via Sarvam (optional) or Groq whisper-large-v3.
 * 2) Routes the clean transcript into routeAIRequest (never sends raw audio to Gemini).
 * 3) Returns KEY_NOT_SET cleanly in zero-key Docker mode so the offline parser takes over.
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const body = req.body || {};
  const audioBase64 = (body.audioBase64 || "").toString().trim();
  const mimeType = (body.mimeType || "audio/webm").toString();
  const fallbackTranscript = (body.fallbackTranscript || body.transcript || body.spokenText || "").toString().trim();
  const targetLang = body.targetLang === "en" ? "en" : "ta";
  const preferredProvider = body.preferredProvider || DEFAULT_PROVIDER;
  const customPersona = (body.customPersona || "").toString().trim();
  const override = (body.apiKeyOverride || "").toString().trim();

  const sarvamKey = (body.sarvamApiKey || (!override.startsWith("gsk_") && !override.startsWith("AIza") ? override : "") || process.env.SARVAM_API_KEY || "").toString().trim();
  const groqKey = (override.startsWith("gsk_") ? override : "") || process.env.GROQ_API_KEY || "";
  const geminiKey = (override.startsWith("AIza") ? override : "") || process.env.GEMINI_API_KEY || "";

  if (!sarvamKey && !groqKey && !geminiKey) {
    return res.status(200).json({ ok: false, reason: "KEY_NOT_SET", fallbackTranscript });
  }

  // Dedicated Speech-to-Text Stage (Sarvam saaras:v4 if configured, else Groq whisper-large-v3)
  let sttText = "";
  let sttProvider = null;
  if (audioBase64) {
    if (sarvamKey) {
      try {
        sttText = await transcribeWithSarvam({ audioBase64, mimeType, targetLang, apiKey: sarvamKey });
        if (sttText) sttProvider = "sarvam";
      } catch (err) {
        console.warn("Sarvam STT failed, falling back to Groq whisper-large-v3:", err.message);
      }
    }
    if (!sttText && groqKey) {
      try {
        sttText = await transcribeWithGroqWhisper({ audioBase64, mimeType, targetLang, apiKey: groqKey });
        if (sttText) sttProvider = "groq";
      } catch (err) {
        console.warn("Groq whisper-large-v3 failed:", err.message);
      }
    }
  }

  const finalTranscript = sttText || fallbackTranscript;

  if (body.previewOnly) {
    return res.status(200).json({
      ok: Boolean(finalTranscript),
      previewOnly: true,
      provider: sttProvider,
      transcript: finalTranscript
    });
  }

  if (!finalTranscript) {
    return res.status(200).json({
      ok: false,
      reason: !sarvamKey && !groqKey ? "KEY_NOT_SET" : "EMPTY_AUDIO",
      fallbackTranscript
    });
  }

  const now = new Date();
  const currentDateTime = body.currentDateTime || {
    date: now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
    time: now.toLocaleTimeString("en-US", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }),
    dayOfWeek: now.toLocaleDateString("ta-IN", { timeZone: "Asia/Kolkata", weekday: "long" }),
    timestampMs: Date.now()
  };
  const uiState = body.uiState || { activeTab: "home", isLedgerOpen: false, isVoiceMuted: false };
  const shopState = body.shopState || { inventory: [], udhaarLedger: [], todaySales: 0, recentTransactions: [] };
  const pendingContext = body.pendingContext || null;
  const chatHistory = Array.isArray(body.chatHistory) ? body.chatHistory.slice(-6) : [];
  const txnId = `TXN-${currentDateTime.timestampMs || Date.now()}`;

  const systemPrompt = buildSystemPrompt({ targetLang, customPersona, currentDateTime, txnId, transcript: finalTranscript });
  const result = await routeAIRequest({
    systemPrompt,
    preferredProvider,
    apiKeyOverride: override,
    userContext: {
      transactionId: txnId,
      currentDateTime,
      uiState,
      shopState,
      chatHistory,
      pendingContext,
      transcript: finalTranscript
    }
  });

  return res.status(200).json({ ...result, sttProvider, transcript: finalTranscript });
}
