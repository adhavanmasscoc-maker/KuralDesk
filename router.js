/**
 * KuralDesk AI — Multi-Provider LLM Router (Groq Default + Switchable Gemini)
 *
 * Default provider: "groq" (openai/gpt-oss-120b with reasoning_effort: "low")
 * Switchable at runtime via voice ("switch to gemini" / "switch to groq") or /admin studio.
 */

export const DEFAULT_PROVIDER = "groq";

const GROQ_MODELS = ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"];
const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-2.5-flash"];

async function callGroq({ systemPrompt, userContext, apiKey }) {
  if (!apiKey) throw new Error("GROQ_KEY_NOT_SET");

  const errors = [];
  for (const model of GROQ_MODELS) {
    try {
      const payload = {
        model,
        temperature: 0.2,
        max_tokens: 350,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: JSON.stringify(userContext) }
        ]
      };
      if (model.startsWith("openai/gpt-oss")) {
        payload.reasoning_effort = "low";
      }

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        errors.push(`${model}:${response.status}`);
        continue;
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      return {
        provider: "groq",
        model,
        parsed: JSON.parse(content)
      };
    } catch (err) {
      errors.push(`${model}:${err.message}`);
    }
  }

  throw new Error(`GROQ_FAILED: ${errors.join(", ")}`);
}

async function callGemini({ systemPrompt, userContext, apiKey }) {
  if (!apiKey) throw new Error("GEMINI_KEY_NOT_SET");

  const errors = [];
  for (const model of GEMINI_MODELS) {
    try {
      const genConfig = {
        responseMimeType: "application/json",
        temperature: 0.25
      };
      if (model === "gemini-2.5-flash") {
        genConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${systemPrompt}\n\nINPUT_JSON:\n${JSON.stringify(userContext)}` }] }],
            generationConfig: genConfig
          })
        }
      );

      if (!response.ok) {
        errors.push(`${model}:${response.status}`);
        continue;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      return {
        provider: "gemini",
        model,
        parsed: JSON.parse(rawText)
      };
    } catch (err) {
      errors.push(`${model}:${err.message}`);
    }
  }

  throw new Error(`GEMINI_FAILED: ${errors.join(", ")}`);
}

/**
 * Routes a KuralDesk AI parse request to Groq or Gemini, with automatic failover.
 */
export async function routeAIRequest({
  systemPrompt,
  userContext,
  preferredProvider = DEFAULT_PROVIDER,
  apiKeyOverride = ""
}) {
  const override = (apiKeyOverride || "").trim();
  const groqKey = (override.startsWith("gsk_") ? override : "") || process.env.GROQ_API_KEY || "";
  const geminiKey = (override.startsWith("AIza") ? override : "") || process.env.GEMINI_API_KEY || "";

  if (!groqKey && !geminiKey) {
    return { ok: false, reason: "KEY_NOT_SET" };
  }

  const order = preferredProvider === "gemini" ? ["gemini", "groq"] : ["groq", "gemini"];
  const errors = [];

  for (const provider of order) {
    try {
      if (provider === "groq" && groqKey) {
        const result = await callGroq({ systemPrompt, userContext, apiKey: groqKey });
        return { ok: true, ...result };
      }
      if (provider === "gemini" && geminiKey) {
        const result = await callGemini({ systemPrompt, userContext, apiKey: geminiKey });
        return { ok: true, ...result };
      }
    } catch (err) {
      errors.push({ provider, error: err.message });
    }
  }

  return { ok: false, reason: "PROVIDER_ERROR", errors };
}
