/**
 * Vercel Serverless Function / Express Handler: /api/health
 * Reports server LLM and Groq Whisper STT availability without leaking secrets.
 */
export default function handler(_req, res) {
  return res.status(200).json({
    ok: true,
    service: "KuralDesk AI",
    hasServerKey: Boolean(process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY),
    hasGroqKey: Boolean(process.env.GROQ_API_KEY)
  });
}
