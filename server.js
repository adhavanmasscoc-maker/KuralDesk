import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
  try { process.loadEnvFile(envPath); } catch {}
}

import parseHandler from "./api/parse.js";
import ttsHandler from "./api/tts.js";
import conversationHandler from "./api/conversation.js";
import healthHandler from "./api/health.js";
import transcribeHandler from "./api/transcribe.js";
import agentHandler from "./api/agent.js";
import configHandler from "./api/config.js";

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");

const app = express();
app.use(express.json({ limit: "6mb" }));
app.use("/src", express.static(path.join(__dirname, "src")));

/**
 * Ensures the lightweight JSON persistence file exists for Docker/local runs.
 */
function ensureStoreFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_FILE)) {
    fs.writeFileSync(STORE_FILE, JSON.stringify({ updatedAt: null, state: null }, null, 2));
  }
}

app.get(["/", "/admin"], (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/api/health", (req, res) => healthHandler(req, res));

app.get("/api/config", (req, res) => configHandler(req, res));
app.post("/api/config", (req, res) => configHandler(req, res));

app.post("/api/transcribe", (req, res) => transcribeHandler(req, res));

app.post("/api/agent", (req, res) => agentHandler(req, res));

app.get("/api/state", (_req, res) => {
  try {
    ensureStoreFile();
    const raw = JSON.parse(fs.readFileSync(STORE_FILE, "utf8"));
    res.json({ ok: true, ...raw });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/state", (req, res) => {
  try {
    ensureStoreFile();
    const payload = { updatedAt: new Date().toISOString(), state: req.body?.state || null };
    fs.writeFileSync(STORE_FILE, JSON.stringify(payload, null, 2));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/parse", (req, res) => parseHandler(req, res));
app.get("/api/tts", (req, res) => ttsHandler(req, res));
app.post("/api/tts", (req, res) => ttsHandler(req, res));
app.get("/api/conversation", (req, res) => conversationHandler(req, res));
app.post("/api/conversation", (req, res) => conversationHandler(req, res));
app.delete("/api/conversation", (req, res) => conversationHandler(req, res));

app.listen(PORT, () => {
  console.log(`KuralDesk AI running on http://localhost:${PORT}`);
});
