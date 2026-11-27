import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

/**
 * Vercel Serverless Function: /api/tts
 * Generates crisp, energetic Tamil neural speech (ta-IN-ValluvarNeural at +22% speed)
 * via Microsoft Edge Neural TTS, with Google Translate TTS fallback on transient error.
 */
export default async function handler(req, res) {
  const text = (req.query.text || req.body?.text || "").toString().trim();
  if (!text) {
    return res.status(400).json({ error: "Missing text" });
  }

  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(
      "ta-IN-ValluvarNeural",
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );

    const { audioStream } = tts.toStream(text, {
      rate: "+22%",
      pitch: "+2Hz"
    });

    const chunks = [];
    for await (const chunk of audioStream) {
      chunks.push(chunk);
    }

    const audioBuffer = Buffer.concat(chunks);
    if (!audioBuffer.length) throw new Error("Empty audio buffer from Edge TTS");

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.status(200).send(audioBuffer);
  } catch (edgeErr) {
    // Fallback to Google Translate TTS if Edge TTS fails
    try {
      const truncated = text.slice(0, 200);
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ta&client=tw-ob&q=${encodeURIComponent(truncated)}`;
      const response = await fetch(ttsUrl, {
        headers: { "User-Agent": "Mozilla/5.0" }
      });
      if (!response.ok) throw new Error("Fallback TTS failed");
      const arr = await response.arrayBuffer();
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Cache-Control", "public, max-age=3600");
      return res.status(200).send(Buffer.from(arr));
    } catch (fallbackErr) {
      return res.status(500).json({ error: edgeErr.message || fallbackErr.message });
    }
  }
}
