/**
 * Vercel Serverless Function: /api/tts
 * Streams Tamil (ta-IN) MP3 audio as a reliable fallback when the user's
 * desktop browser lacks a native Tamil speechSynthesis voice pack.
 */
export default async function handler(req, res) {
  const text = (req.query.text || "").toString().trim();
  if (!text) {
    return res.status(400).json({ error: "Missing text query parameter" });
  }

  try {
    const truncated = text.slice(0, 200);
    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ta&client=tw-ob&q=${encodeURIComponent(truncated)}`;
    const response = await fetch(ttsUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
      }
    });

    if (!response.ok) {
      return res.status(502).json({ error: "Upstream TTS unavailable" });
    }

    const arrayBuffer = await response.arrayBuffer();
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.status(200).send(Buffer.from(arrayBuffer));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
