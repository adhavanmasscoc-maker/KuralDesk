import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const CONV_FILE = path.join(DATA_DIR, "conversations.json");

function readConversations() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(CONV_FILE)) {
      fs.writeFileSync(CONV_FILE, JSON.stringify({ conversations: [] }, null, 2));
    }
    return JSON.parse(fs.readFileSync(CONV_FILE, "utf8"));
  } catch {
    return { conversations: [] };
  }
}

function writeConversations(data) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(CONV_FILE, JSON.stringify(data, null, 2));
    return true;
  } catch {
    return false;
  }
}

/**
 * Conversation History Endpoint (/api/conversation)
 * Stores and retrieves full voice-as-text conversation turns in data/conversations.json
 * (and gracefully returns accepted status on read-only serverless filesystems where client localStorage persists).
 */
export default async function handler(req, res) {
  if (req.method === "GET") {
    const db = readConversations();
    return res.status(200).json({ ok: true, conversations: db.conversations });
  }

  if (req.method === "POST") {
    const { entry } = req.body || {};
    if (!entry || !entry.text) {
      return res.status(400).json({ ok: false, error: "Missing conversation entry" });
    }

    const record = {
      id: entry.id || `MSG-${Date.now()}`,
      role: entry.role || "user",
      text: entry.text,
      spokenText: entry.spokenText || null,
      intent: entry.intent || null,
      uiCommand: entry.uiCommand || null,
      date: entry.date || new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
      time: entry.time || new Date().toLocaleTimeString("en-US", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }),
      timestamp: entry.timestamp || new Date().toISOString()
    };

    const db = readConversations();
    db.conversations.unshift(record);
    if (db.conversations.length > 200) db.conversations = db.conversations.slice(0, 200);
    const persistedToFile = writeConversations(db);

    return res.status(200).json({ ok: true, persistedToFile, record });
  }

  if (req.method === "DELETE") {
    writeConversations({ conversations: [] });
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
