import { routeAIRequest, DEFAULT_PROVIDER } from "../router.js";
import { buildSystemPrompt } from "./parse.js";

const GEMINI_AUDIO_MODELS = ["gemini-2.5-flash", "gemini-3.5-flash-lite"];

async function transcribeWithGroqWhisper({ audioBase64, mimeType, targetLang, apiKey }) {
  const cleanMime = (mimeType || "audio/webm").split(";")[0].trim() || "audio/webm";
  const ext = cleanMime.includes("mp4") ? "m4a"
            : cleanMime.includes("ogg") ? "ogg"
            : cleanMime.includes("wav") ? "wav"
            : "webm";
  const form = new FormData();
  form.append("file", new Blob([Buffer.from(audioBase64, "base64")], { type: cleanMime }), `voice.${ext}`);
  form.append("model", "whisper-large-v3-turbo");
  form.append("language", targetLang === "en" ? "en" : "ta");
  form.append(
    "prompt",
    targetLang === "en"
      ? "KuralDesk kirana shop: Ponni rice, toor dal, red banana, sevvazhai, sugar, keerai, maggi, milk, oil, Murugan, Selvam, 200 rupees, udhaar, gpay, cash."
      : "அண்ணாச்சி கடை: செவ்வாழை, பொன்னி அரிசி, துவரம் பருப்பு, சர்க்கரை, கீரை, சமையல் எண்ணெய், மேகி, பால், 200 ரூபாய், இருநூறு ரூபாய், முருகன், செல்வம், கடன், ஜிபே, ரொக்கம், ஸ்டாக்."
  );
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

async function callGeminiAudioJson({ audioBase64, mimeType, promptText, apiKey, temperature = 0.2 }) {
  const cleanMime = (mimeType || "audio/webm").split(";")[0].trim() || "audio/webm";
  const errors = [];
  for (const model of GEMINI_AUDIO_MODELS) {
    try {
      const genConfig = {
        responseMimeType: "application/json",
        temperature
      };
      if (model === "gemini-2.5-flash") {
        genConfig.thinkingConfig = { thinkingBudget: 0 };
      }
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{
              parts: [
                { inlineData: { mimeType: cleanMime, data: audioBase64 } },
                { text: promptText }
              ]
            }],
            generationConfig: genConfig
          })
        }
      );
      if (!res.ok) {
        errors.push(`${model}:${res.status}`);
        continue;
      }
      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      return {
        ok: true,
        provider: "gemini",
        model,
        parsed: JSON.parse(raw)
      };
    } catch (err) {
      errors.push(`${model}:${err.message}`);
    }
  }
  throw new Error(`GEMINI_AUDIO_FAILED: ${errors.join(", ")}`);
}

async function analyzeAudioWithGemini({ audioBase64, mimeType, systemPrompt, userContext, apiKey }) {
  return callGeminiAudioJson({
    audioBase64,
    mimeType,
    apiKey,
    promptText: `${systemPrompt}\n\nListen carefully to the audio (Tamil, Tanglish, or Indian English). First accurately transcribe/rephrase what was spoken into "rephrased_input", then complete the action cleanly.\n\nCONTEXT_JSON:\n${JSON.stringify(userContext)}`
  });
}

async function transcribeAudioWithGemini({ audioBase64, mimeType, targetLang, apiKey }) {
  const res = await callGeminiAudioJson({
    audioBase64,
    mimeType,
    apiKey,
    temperature: 0.1,
    promptText: `Listen to this ${targetLang === "en" ? "Indian English / Tanglish" : "Tamil / Tanglish"} Kirana shop voice clip. Transcribe and cleanly rephrase it in one short line with accurate product names, quantities, prices, and customer names. Return ONLY JSON: {"transcript":"..."}`
  });
  return (res.parsed?.transcript || "").toString().trim();
}

/**
 * Unified Multimodal Agent Handler: /api/agent
 * Handles Record -> Tick (✓) raw audio + rephrasing via Gemini 2.5 Flash or Groq Whisper + gpt-oss-120b,
 * or text/fallbackTranscript gracefully with zero-key KEY_NOT_SET detection.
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

  const groqKey = (override.startsWith("gsk_") ? override : "") || process.env.GROQ_API_KEY || "";
  const geminiKey = (override.startsWith("AIza") ? override : "") || process.env.GEMINI_API_KEY || "";

  if (!groqKey && !geminiKey) {
    return res.status(200).json({ ok: false, reason: "KEY_NOT_SET", fallbackTranscript });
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
  const previewOnly = Boolean(body.previewOnly);

  // Fast Transcript-Only Preview (used on Android mobile before user taps ✓ or 🔄)
  if (previewOnly) {
    if (!audioBase64) {
      return res.status(200).json({ ok: Boolean(fallbackTranscript), previewOnly: true, transcript: fallbackTranscript });
    }
    if (groqKey) {
      try {
        const sttText = await transcribeWithGroqWhisper({ audioBase64, mimeType, targetLang, apiKey: groqKey });
        return res.status(200).json({ ok: true, previewOnly: true, provider: "groq", transcript: sttText || fallbackTranscript });
      } catch (err) {
        console.warn("Preview Whisper failed:", err.message);
      }
    }
    if (geminiKey) {
      try {
        const gemText = await transcribeAudioWithGemini({ audioBase64, mimeType, targetLang, apiKey: geminiKey });
        return res.status(200).json({ ok: true, previewOnly: true, provider: "gemini", transcript: gemText || fallbackTranscript });
      } catch (err) {
        console.warn("Preview Gemini failed:", err.message);
      }
    }
    return res.status(200).json({ ok: Boolean(fallbackTranscript), previewOnly: true, transcript: fallbackTranscript });
  }

  // Track 1: Raw Audio Multimodal Pipeline
  if (audioBase64) {
    // Try Gemini 2.5 Flash native multimodal audio first if Gemini preferred or Groq key unavailable
    if ((preferredProvider === "gemini" || !groqKey) && geminiKey) {
      try {
        const systemPrompt = buildSystemPrompt({ targetLang, customPersona, currentDateTime, txnId, transcript: "[AUDIO]" });
        const geminiRes = await analyzeAudioWithGemini({
          audioBase64,
          mimeType,
          systemPrompt,
          userContext: { transactionId: txnId, currentDateTime, uiState, shopState, chatHistory, pendingContext, fallbackTranscript },
          apiKey: geminiKey
        });
        return res.status(200).json({ ...geminiRes, transcript: geminiRes.parsed?.rephrased_input || fallbackTranscript });
      } catch (err) {
        console.warn("Gemini audio fallback -> Groq Whisper:", err.message);
      }
    }

    // Primary / Failover: Groq whisper-large-v3-turbo STT + LLM parse
    if (groqKey) {
      try {
        const sttText = await transcribeWithGroqWhisper({ audioBase64, mimeType, targetLang, apiKey: groqKey });
        const finalTranscript = sttText || fallbackTranscript;
        if (!finalTranscript) {
          return res.status(200).json({ ok: false, reason: "EMPTY_AUDIO" });
        }
        const systemPrompt = buildSystemPrompt({ targetLang, customPersona, currentDateTime, txnId, transcript: finalTranscript });
        const llmRes = await routeAIRequest({
          systemPrompt,
          preferredProvider,
          apiKeyOverride: override,
          userContext: { transactionId: txnId, currentDateTime, uiState, shopState, chatHistory, pendingContext, transcript: finalTranscript }
        });
        return res.status(200).json({ ...llmRes, transcript: finalTranscript });
      } catch (err) {
        if (geminiKey) {
          try {
            const systemPrompt = buildSystemPrompt({ targetLang, customPersona, currentDateTime, txnId, transcript: "[AUDIO]" });
            const geminiRes = await analyzeAudioWithGemini({
              audioBase64,
              mimeType,
              systemPrompt,
              userContext: { transactionId: txnId, currentDateTime, uiState, shopState, chatHistory, pendingContext, fallbackTranscript },
              apiKey: geminiKey
            });
            return res.status(200).json({ ...geminiRes, transcript: geminiRes.parsed?.rephrased_input || fallbackTranscript });
          } catch {}
        }
        console.warn("Whisper audio failed, falling back to fallbackTranscript:", err.message);
      }
    }
  }

  // Track 2: Text / fallbackTranscript path
  if (!fallbackTranscript) {
    return res.status(400).json({ ok: false, reason: "MISSING_INPUT" });
  }

  const systemPrompt = buildSystemPrompt({ targetLang, customPersona, currentDateTime, txnId, transcript: fallbackTranscript });
  const result = await routeAIRequest({
    systemPrompt,
    preferredProvider,
    apiKeyOverride: override,
    userContext: { transactionId: txnId, currentDateTime, uiState, shopState, chatHistory, pendingContext, transcript: fallbackTranscript }
  });
  return res.status(200).json({ ...result, transcript: fallbackTranscript });
}
