import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

const ALLOWED_VOICES = new Set([
  "ta-IN-PallaviNeural",
  "ta-IN-ValluvarNeural",
  "en-IN-NeerjaNeural",
  "en-IN-PrabhatNeural"
]);

/**
 * Vercel Serverless Function / Express Handler: /api/tts
 * Supports GET and POST with dynamic voice, speed (rate: 0.65-1.35, default 0.90),
 * and pitch (-15 to +15 Hz) using Microsoft Edge Neural TTS + Google TTS fallback.
 */
export default async function handler(req, res) {
  const src = req.method === "POST" ? (req.body || {}) : (req.query || {});
  const text = (src.text || "").toString().trim();
  if (!text) {
    return res.status(400).json({ error: "Missing text" });
  }

  const voice = ALLOWED_VOICES.has(src.voice) ? src.voice : "ta-IN-PallaviNeural";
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
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.status(200).send(audioBuffer);
  } catch (edgeErr) {
    try {
      const tl = voice.startsWith("en-") ? "en" : "ta";
      const truncated = text.slice(0, 200);
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${tl}&client=tw-ob&q=${encodeURIComponent(truncated)}`;
      const response = await fetch(ttsUrl, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(3000)
      });
      if (!response.ok) throw new Error("Fallback TTS failed");
      const arr = await response.arrayBuffer();
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).send(Buffer.from(arr));
    } catch (fallbackErr) {
      return res.status(500).json({ error: edgeErr.message || fallbackErr.message });
    }
  }
}
