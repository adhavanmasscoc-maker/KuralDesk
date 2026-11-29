import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { routeAIRequest, DEFAULT_PROVIDER, sanitizeGeminiModel } from "../router.js";
import { buildSystemPrompt } from "./parse.js";

const KIRANA_STT_KEYTERMS = [
  "பொன்னி அரிசி", "துவரம் பருப்பு", "சர்க்கரை", "கீரை கட்டு",
  "சமையல் எண்ணெய்", "வாழைப்பழம்", "செவ்வாழை", "சீரக சம்பா",
  "இருட்டுக்கடை அல்வா", "முருகன்", "செல்வம்", "சங்கர்", "குமார்",
  "ரமேஷ்", "ராஜா", "கார்த்திக்", "கடன்", "உதார்", "ரொக்கம்", "ஜிபே", "ஸ்டாக்"
];

const KIRANA_STT_PROMPT =
  "Tamil and Tanglish Kirana maligai shop billing: இருட்டுக்கடை அல்வா iruttukadai halwa, சீரக சம்பா seeraga samba, பொன்னி அரிசி ponni arisi, துவரம் பருப்பு thuvaram paruppu, சர்க்கரை sakkarai, செவ்வாழை sevvazhai, வாழைப்பழம் vazhaipazham, மேகி maggi packet, கடன் kadan udhaar, ரொக்கம் cash, ஜிபே gpay, ஸ்டாக் ஏத்து stock add pannu, கிலோ kilo, ரூபாய் rubai, முருகன் Murugan, செல்வம் Selvam, சங்கர் Sankar Shankar, குமார் Kumar, ராஜா Raja, கார்த்திக் Karthik, அருள்நிதி Arulnithi.";

function buildAudioFileBlob(audioBase64, mimeType) {
  const cleanMime = (mimeType || "audio/webm").split(";")[0].trim() || "audio/webm";
  const ext = cleanMime.includes("mp4") ? "m4a"
            : cleanMime.includes("ogg") ? "ogg"
            : cleanMime.includes("wav") ? "wav"
            : "webm";
  return {
    cleanMime,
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
    signal: AbortSignal.timeout(8500),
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
    signal: AbortSignal.timeout(8500),
    body: form
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || `Groq Whisper HTTP ${res.status}`);
  return (data.text || "").toString().trim();
}

async function transcribeWithGeminiAudio({ audioBase64, mimeType, targetLang, apiKey, requestedModel }) {
  const { cleanMime } = buildAudioFileBlob(audioBase64, mimeType);
  const primaryModel = requestedModel ? sanitizeGeminiModel(requestedModel) : "gemini-3.8-flash";
  const sttModels = [primaryModel, "gemini-4-hydrogen", "gemini-3.6-flash"].filter((m, i, arr) => arr.indexOf(m) === i);
  let lastErr = "Gemini STT unavailable";
  for (const model of sttModels) {
    const genCfg = { responseMimeType: "application/json", temperature: 0.1 };
    if (model === "gemini-3.8-flash") genCfg.thinkingConfig = { thinkingBudget: 0 };
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(8500),
        body: JSON.stringify({
          contents: [{
            parts: [
              { inlineData: { mimeType: cleanMime, data: audioBase64 } },
              {
                text: `Listen carefully to this ${targetLang === "en" ? "Indian English / Tanglish" : "Tamil / Tanglish"} Kirana shop voice clip. Transcribe ONLY what the speaker actually said as clean text (preserve customer names, grocery items, quantities, rupees, and questions like who bought today). Return ONLY JSON: {"transcript":"..."}`
              }
            ]
          }],
          generationConfig: genCfg
        })
      }
    );
    if (!res.ok) {
      lastErr = `Gemini ${model} HTTP ${res.status}`;
      continue;
    }
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(raw);
    if (parsed?.transcript) return String(parsed.transcript).trim();
  }
  throw new Error(lastErr);
}

async function transcribeWithElevenLabsScribe({ audioBase64, mimeType, targetLang }) {
  if (!process.env.ELEVENLABS_API_KEY) throw new Error("ELEVENLABS_KEY_NOT_SET");
  const { blob, cleanMime, filename } = buildAudioFileBlob(audioBase64, mimeType);
  const file = typeof File !== "undefined" ? new File([blob], filename, { type: cleanMime }) : blob;
  const client = new ElevenLabsClient();
  const result = await Promise.race([
    client.speechToText.convert({
      file,
      modelId: "scribe_v3",
      languageCode: targetLang === "en" ? "eng" : "tam",
      keyterms: KIRANA_STT_KEYTERMS,
      noVerbatim: true
    }),
    new Promise((_, rej) => setTimeout(() => rej(new Error("ElevenLabs Scribe timeout")), 8500))
  ]);
  return (result?.text || "").toString().trim();
}

function pickBestTranscript({ sarvamText, groqText, geminiText, elevenText, fallbackTranscript, targetLang, preferredStt = "auto" }) {
  const candidates = [
    { source: "browser", text: fallbackTranscript },
    { source: "elevenlabs", text: elevenText },
    { source: "sarvam", text: sarvamText },
    { source: "gemini", text: geminiText },
    { source: "groq", text: groqText }
  ].filter(c => c.text && c.text.trim().length > 0);

  if (!candidates.length) return { text: "", source: null };
  if (candidates.length === 1) return candidates[0];

  const scoreText = (c) => {
    const t = c.text.trim();
    let s = 0;
    if (/[\u0B80-\u0BFF]/.test(t) && targetLang === "ta") s += 25;
    if (/(கிலோ|லிட்டர்|பாக்கெட்|கட்டு|ரூபாய்|கடன்|ஜிபே|ரொக்கம்|ஸ்டாக்|வந்தது|வந்திருக்கு|வந்துருக்கு|வாங்க|அரிசி|பருப்பு|சர்க்கரை|வாழைப்பழம்|சீரக|பால்|kg|kilo|gpay|kadan|rice|sugar)/i.test(t)) s += 25;
    if (t.length >= 4 && t.length <= 240) s += 12;
    if (/(.)\1{5,}/.test(t)) s -= 45; // penalize Whisper repetition loops
    if (/(குமால|புடா|சப்ஸ்கிரைப்|subscribe|thank you for watching|amara\.org|[^\u0000-\u007F\u0B80-\u0BFF\s])/i.test(t)) s -= 60; // penalize Whisper hallucinations & non-Tamil/Latin script artifacts
    if (preferredStt && preferredStt !== "auto" && c.source === preferredStt) s += 22;
    if (c.source === "browser") s += 18;
    if (c.source === "elevenlabs") s += 17;
    if (c.source === "sarvam") s += 16;
    if (c.source === "gemini") s += 14;
    if (c.source === "groq") s += 6;
    return s;
  };

  candidates.sort((a, b) => scoreText(b) - scoreText(a));
  return candidates[0];
}

/**
 * Dual-Key Preprocessing + Best-Response Finalizer (/api/agent):
 * 1) Preprocesses audio using ALL configured STT keys in parallel (Sarvam + Groq whisper-large-v3 + Gemini audio-to-text)
 *    and selects the cleanest transcript.
 * 2) Sends the transcript through routeAIRequest (which runs Groq + Gemini in parallel and picks the highest-scoring response).
 * 3) Returns KEY_NOT_SET cleanly in zero-key Docker mode.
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
  const requestedGeminiModel = (body.geminiModel || body.model || "").toString().trim();
  const requestedGroqModel = (body.groqModel || "").toString().trim();
  const preferredStt = (body.sttEngine || "auto").toString().trim();

  const sarvamKey = (body.sarvamApiKey || (!override.startsWith("gsk_") && !override.startsWith("AIza") && !override.startsWith("sk_") ? override : "") || process.env.SARVAM_API_KEY || "").toString().trim();
  const groqKey = (override.startsWith("gsk_") ? override : "") || process.env.GROQ_API_KEY || "";
  const geminiKey = (override.startsWith("AIza") ? override : "") || process.env.GEMINI_API_KEY || "";
  const hasElevenKey = Boolean(process.env.ELEVENLABS_API_KEY);

  if (!sarvamKey && !groqKey && !geminiKey && !hasElevenKey) {
    return res.status(200).json({ ok: false, reason: "KEY_NOT_SET", fallbackTranscript });
  }

  let sarvamText = "";
  let groqText = "";
  let geminiText = "";
  let elevenText = "";
  const sttErrors = [];

  if (audioBase64) {
    const tasks = [];
    let resolvedFast = false;
    let notifyFast = null;
    const fastWinnerSignal = new Promise(r => { notifyFast = r; });

    const markFast = (text) => {
      if (text && !resolvedFast) {
        resolvedFast = true;
        if (notifyFast) notifyFast(text);
      }
    };

    if (hasElevenKey) {
      tasks.push(
        transcribeWithElevenLabsScribe({ audioBase64, mimeType, targetLang })
          .then(t => { elevenText = t; markFast(t); })
          .catch(err => { sttErrors.push(`elevenlabs:${err.message}`); console.warn("ElevenLabs Scribe failed:", err.message); })
      );
    }
    if (sarvamKey) {
      tasks.push(
        transcribeWithSarvam({ audioBase64, mimeType, targetLang, apiKey: sarvamKey })
          .then(t => { sarvamText = t; markFast(t); })
          .catch(err => { sttErrors.push(`sarvam:${err.message}`); console.warn("Sarvam STT failed:", err.message); })
      );
    }
    if (groqKey) {
      tasks.push(
        transcribeWithGroqWhisper({ audioBase64, mimeType, targetLang, apiKey: groqKey })
          .then(t => { groqText = t; markFast(t); })
          .catch(err => { sttErrors.push(`groq:${err.message}`); console.warn("Groq whisper-large-v3 failed:", err.message); })
      );
    }
    if (geminiKey) {
      tasks.push(
        transcribeWithGeminiAudio({ audioBase64, mimeType, targetLang, apiKey: geminiKey, requestedModel: requestedGeminiModel })
          .then(t => { geminiText = t; markFast(t); })
          .catch(err => { sttErrors.push(`gemini:${err.message}`); console.warn("Gemini audio STT failed:", err.message); })
      );
    }

    const allDone = Promise.allSettled(tasks);
    if (tasks.length) {
      const graceMs = preferredStt === "elevenlabs" ? 1200 : 350;
      await Promise.race([
        fastWinnerSignal.then(() => Promise.race([allDone, new Promise(r => setTimeout(r, graceMs))])),
        allDone,
        new Promise(r => setTimeout(r, 8800))
      ]);
    }
  }

  const best = pickBestTranscript({ sarvamText, groqText, geminiText, elevenText, fallbackTranscript, targetLang, preferredStt });
  const finalTranscript = best.text;

  if (body.previewOnly) {
    return res.status(200).json({
      ok: Boolean(finalTranscript),
      previewOnly: true,
      provider: best.source,
      transcript: finalTranscript,
      sttErrors: finalTranscript ? undefined : sttErrors
    });
  }

  if (!finalTranscript) {
    return res.status(200).json({ ok: false, reason: "EMPTY_AUDIO", fallbackTranscript, sttErrors });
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
    requestedGeminiModel,
    requestedGroqModel,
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

  return res.status(200).json({
    ...result,
    sttProvider: best.source,
    transcript: finalTranscript
  });
}
