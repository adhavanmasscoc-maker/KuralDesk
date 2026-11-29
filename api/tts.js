import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

const ALLOWED_EDGE_VOICES = new Set([
  "ta-IN-PallaviNeural",
  "ta-IN-ValluvarNeural",
  "en-IN-NeerjaNeural",
  "en-IN-PrabhatNeural"
]);

const ALLOWED_ELEVEN_VOICES = new Set([
  "JBFqnCBsd6RMkjVDRZzb", // George (pre-made male, warm narrative)
  "EXAVITQu4vr4xnSDxMaL", // Sarah (pre-made female, soft clear)
  "onwK4e9ZLuTAKqWW03F9"  // Daniel (pre-made male, authoritative)
]);

const ALLOWED_ELEVEN_MODELS = new Set([
  "eleven_v4",
  "eleven_flash_v2_5"
]);

async function synthesizeWithElevenLabs({ text, elevenVoiceId, elevenModel, lang }) {
  if (!process.env.ELEVENLABS_API_KEY) {
    throw new Error("ELEVENLABS_KEY_NOT_SET");
  }
  const cleanVoiceId = ALLOWED_ELEVEN_VOICES.has(elevenVoiceId)
    ? elevenVoiceId
    : "JBFqnCBsd6RMkjVDRZzb";
  const modelId = ALLOWED_ELEVEN_MODELS.has(elevenModel) ? elevenModel : "eleven_v4";

  const client = new ElevenLabsClient();
  const convertOpts = {
    text,
    modelId,
    outputFormat: "mp3_44100_128",
    voiceSettings: {
      stability: 0.45,
      similarityBoost: 0.75
    }
  };
  if (modelId === "eleven_v4") {
    convertOpts.languageCode = lang === "en" ? "en" : "ta";
  }

  const audioStream = await Promise.race([
    client.textToSpeech.convert(cleanVoiceId, convertOpts),
    new Promise((_, rej) => setTimeout(() => rej(new Error("ElevenLabs TTS timeout")), 6500))
  ]);

  const chunks = [];
  for await (const chunk of audioStream) {
    chunks.push(Buffer.from(chunk));
  }
  const buf = Buffer.concat(chunks);
  if (!buf.length) throw new Error("Empty audio buffer from ElevenLabs");
  return buf;
}

/**
 * Vercel Serverless Function / Express Handler: /api/tts
 * Supports:
 * 1) Edge Neural TTS (ta-IN-PallaviNeural / ta-IN-ValluvarNeural)
 * 2) ElevenLabs AI Voice (eleven_v4 / eleven_flash_v2_5 via ELEVENLABS_API_KEY)
 * 3) Google Translate TTS emergency fallback
 */
export default async function handler(req, res) {
  const src = req.method === "POST" ? (req.body || {}) : (req.query || {});
  const text = (src.text || "").toString().trim();
  if (!text) {
    return res.status(400).json({ error: "Missing text" });
  }

  const rawVoice = (src.voice || "").toString().trim();
  const useElevenLabs = src.engine === "elevenlabs" || rawVoice.startsWith("eleven:");
  const elevenVoiceId = (src.elevenVoiceId || (rawVoice.startsWith("eleven:") ? rawVoice.slice(7) : "")).trim();
  const elevenModel = (src.elevenModel || "eleven_v4").toString().trim();
  const lang = src.lang === "en" || rawVoice.startsWith("en-") ? "en" : "ta";

  if (useElevenLabs && process.env.ELEVENLABS_API_KEY) {
    try {
      const elevenBuf = await synthesizeWithElevenLabs({ text, elevenVoiceId, elevenModel, lang });
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("X-TTS-Provider", "elevenlabs");
      res.setHeader("Cache-Control", "public, max-age=3600");
      return res.status(200).send(elevenBuf);
    } catch (elevenErr) {
      console.warn("ElevenLabs TTS failed, falling back to Edge Neural:", elevenErr.message);
    }
  }

  const voice = ALLOWED_EDGE_VOICES.has(rawVoice)
    ? rawVoice
    : (lang === "en" ? "en-IN-NeerjaNeural" : "ta-IN-PallaviNeural");
  const rateNum = Math.min(1.35, Math.max(0.65, Number(src.rate) || 0.9));
  const pitchNum = Math.min(15, Math.max(-15, Math.round(Number(src.pitch) || 0)));

  const ratePct = `${rateNum >= 1 ? "+" : ""}${Math.round((rateNum - 1) * 100)}%`;
  const pitchHz = `${pitchNum >= 0 ? "+" : ""}${pitchNum}Hz`;

  try {
    const tts = new MsEdgeTTS();
    await Promise.race([
      tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3),
      new Promise((_, rej) => setTimeout(() => rej(new Error("Edge TTS metadata timeout")), 3000))
    ]);

    const { audioStream } = tts.toStream(text, {
      rate: ratePct,
      pitch: pitchHz
    });

    const audioBuffer = await Promise.race([
      (async () => {
        const chunks = [];
        for await (const chunk of audioStream) {
          chunks.push(chunk);
        }
        return Buffer.concat(chunks);
      })(),
      new Promise((_, rej) => setTimeout(() => rej(new Error("Edge TTS stream timeout")), 3500))
    ]);
    if (!audioBuffer.length) throw new Error("Empty audio buffer from Edge TTS");

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("X-TTS-Provider", "edge-neural");
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.status(200).send(audioBuffer);
  } catch (edgeErr) {
    try {
      const tl = lang === "en" ? "en" : "ta";
      const truncated = text.slice(0, 200);
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${tl}&client=tw-ob&q=${encodeURIComponent(truncated)}`;
      const response = await fetch(ttsUrl, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(3000)
      });
      if (!response.ok) throw new Error("Fallback TTS failed");
      const arr = await response.arrayBuffer();
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("X-TTS-Provider", "google-fallback");
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).send(Buffer.from(arr));
    } catch (fallbackErr) {
      return res.status(500).json({ error: edgeErr.message || fallbackErr.message });
    }
  }
}
