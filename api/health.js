/**
 * Vercel Serverless Function / Express Handler: /api/health
 * Reports server LLM and Multimodal Audio STT availability without leaking secrets.
 */
export default function handler(_req, res) {
  const hasGroqKey = Boolean(process.env.GROQ_API_KEY);
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY);
  const hasSarvamKey = Boolean(process.env.SARVAM_API_KEY);
  return res.status(200).json({
    ok: true,
    service: "KuralDesk AI",
    hasServerKey: hasGroqKey || hasGeminiKey,
    hasGroqKey,
    hasGeminiKey,
    hasSarvamKey,
    hasAudioSTT: hasGroqKey || hasSarvamKey || hasGeminiKey
  });
}
