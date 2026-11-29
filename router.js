/**
 * KuralDesk AI — Multi-Provider LLM Router (Groq Default + Switchable Gemini)
 *
 * Default provider: "groq" (openai/gpt-oss-120b with reasoning_effort: "medium")
 * Switchable at runtime via voice ("switch to gemini" / "switch to groq") or /admin studio.
 */

export const DEFAULT_PROVIDER = "groq";

const GROQ_MODELS = ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"];
const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-4-hydrogen", "gemini-3.8-flash"];

function scoreParsedResponse(res, preferredProvider) {
  if (!res || !res.parsed) return -1;
  const p = res.parsed;
  let score = 0;
  if (p.intent && p.intent !== "UNKNOWN") score += 50;
  if (p.spokenReply && String(p.spokenReply).trim().length > 5) score += 20;
  if (p.uiDisplayText && String(p.uiDisplayText).trim().length > 5) score += 10;
  if (p.rephrased_input && String(p.rephrased_input).trim().length > 2) score += 10;
  if (p.dbRecord && p.dbRecord.type && p.dbRecord.type !== "NONE") score += 10;
  if (p.uiCommand && p.uiCommand !== "NONE") score += 5;
  if (!p.needsFollowUp) score += 5;
  if (res.provider === preferredProvider) score += 2;
  return score;
}

async function callGroq({ systemPrompt, userContext, apiKey }) {
  if (!apiKey) throw new Error("GROQ_KEY_NOT_SET");

  const errors = [];
  for (const model of GROQ_MODELS) {
    try {
      const payload = {
        model,
        temperature: 0.15,
        max_tokens: 1400,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: JSON.stringify(userContext) }
        ]
      };
      if (model.startsWith("openai/gpt-oss")) {
        payload.reasoning_effort = "medium";
      }

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        signal: AbortSignal.timeout(8500),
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
        temperature: 0.15
      };
      if (model === "gemini-2.5-flash") {
        genConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8500),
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

  const errors = [];

  // When both Groq and Gemini keys are available, run BOTH in parallel, wait briefly for a second candidate if one finishes fast, and pick highest score
  if (groqKey && geminiKey) {
    const candidates = [];
    const runAndCollect = (providerName, fn) =>
      fn()
        .then(v => { candidates.push(v); return v; })
        .catch(err => { errors.push({ provider: providerName, error: err?.message }); return null; });

    const pGroq = runAndCollect("groq", () => callGroq({ systemPrompt, userContext, apiKey: groqKey }));
    const pGemini = runAndCollect("gemini", () => callGemini({ systemPrompt, userContext, apiKey: geminiKey }));
    const bothDone = Promise.allSettled([pGroq, pGemini]);

    const firstDone = await Promise.race([pGroq, pGemini]);
    if (firstDone && scoreParsedResponse(firstDone, preferredProvider) >= 85) {
      await Promise.race([bothDone, new Promise(r => setTimeout(r, 450))]);
    } else {
      await Promise.race([bothDone, new Promise(r => setTimeout(r, 8800))]);
    }

    if (candidates.length) {
      candidates.sort((a, b) => scoreParsedResponse(b, preferredProvider) - scoreParsedResponse(a, preferredProvider));
      return { ok: true, ...candidates[0] };
    }
    return { ok: false, reason: "PROVIDER_ERROR", errors };
  }

  const order = preferredProvider === "gemini" ? ["gemini", "groq"] : ["groq", "gemini"];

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
