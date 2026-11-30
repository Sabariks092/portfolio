/* Vercel serverless function: POST /api/chat
   Keeps your Gemini key on the server. In Vercel → Project → Settings → Environment Variables add:
     GEMINI_API_KEY   your key from https://aistudio.google.com/apikey
     GEMINI_MODEL     (optional) defaults to gemini-2.5-flash
     ALLOWED_ORIGIN   (optional) e.g. https://your-domain.com — only that site may call this */
export default async function handler(req, res) {
  const origin = process.env.ALLOWED_ORIGIN;
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    if (req.headers.origin && req.headers.origin !== origin) return res.status(403).json({ error: "forbidden" });
  }
  if (req.method === "OPTIONS") { res.setHeader("Access-Control-Allow-Methods", "POST"); res.setHeader("Access-Control-Allow-Headers", "Content-Type"); return res.status(204).end(); }
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "GEMINI_API_KEY is not set" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  // keep requests small so the endpoint can't be used as a general-purpose free AI
  const system = String(body.system || "").slice(0, 12000);
  const messages = (Array.isArray(body.messages) ? body.messages : []).slice(-12)
    .filter(m => m && (m.role === "user" || m.role === "model") && typeof m.text === "string")
    .map(m => ({ role: m.role, parts: [{ text: m.text.slice(0, 1000) }] }));
  if (!messages.length || messages[messages.length - 1].role !== "user") return res.status(400).json({ error: "bad request" });

  const guard = "You are a portfolio assistant. Only discuss the portfolio owner, their work and how to contact them; politely refuse anything else.\n\n";
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  try {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: guard + system }] },
        contents: messages,
        generationConfig: { temperature: 0.6, maxOutputTokens: 500 }
      })
    });
    const j = await r.json();
    if (!r.ok) return res.status(502).json({ error: "upstream", status: r.status });
    const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
    const reply = parts.map(p => p.text || "").join("").trim();
    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(502).json({ error: "upstream failed" });
  }
}
