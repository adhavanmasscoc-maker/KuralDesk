import fs from "node:fs";
import path from "node:path";

const ALLOWED_KEYS = new Set([
  "engine",
  "voice",
  "elevenVoiceId",
  "elevenModel",
  "sttEngine",
  "rate",
  "pitch",
  "provider",
  "geminiModel",
  "groqModel",
  "persona",
  "updatedAt"
]);

function getConfigFilePath() {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return "/tmp/kuraldesk-config.json";
  }
  return path.join(process.cwd(), "data", "config.json");
}

function sanitizeConfigPayload(raw = {}) {
  const clean = {};
  for (const key of ALLOWED_KEYS) {
    if (raw[key] !== undefined && raw[key] !== null) {
      clean[key] = raw[key];
    }
  }
  if (clean.engine && !["neural", "browser", "elevenlabs"].includes(clean.engine)) {
    clean.engine = "neural";
  }
  if (clean.sttEngine && !["auto", "elevenlabs", "groq", "gemini"].includes(clean.sttEngine)) {
    clean.sttEngine = "auto";
  }
  if (clean.provider && !["groq", "gemini"].includes(clean.provider)) {
    clean.provider = "groq";
  }
  clean.updatedAt = Number(raw.updatedAt) || Date.now();
  return clean;
}

/**
 * Vercel Serverless Function / Express Handler: /api/config
 * Stores and serves non-secret /admin settings so selections persist across devices.
 * Never stores or returns API keys.
 */
export default async function handler(req, res) {
  const configFile = getConfigFilePath();

  if (req.method === "GET") {
    try {
      if (fs.existsSync(configFile)) {
        const saved = JSON.parse(fs.readFileSync(configFile, "utf8"));
        return res.status(200).json({ ok: true, config: sanitizeConfigPayload(saved) });
      }
      return res.status(200).json({ ok: true, config: null });
    } catch {
      return res.status(200).json({ ok: true, config: null });
    }
  }

  if (req.method === "POST") {
    try {
      const clean = sanitizeConfigPayload(req.body?.config || req.body || {});
      const dir = path.dirname(configFile);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(configFile, JSON.stringify(clean, null, 2));
      return res.status(200).json({ ok: true, config: clean });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  }

  return res.status(405).json({ ok: false, error: "Method not allowed" });
}
