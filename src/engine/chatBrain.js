/* ==========================================================
   AI CHAT — how answers are produced
     1. your server endpoint (api/chat.js on Vercel keeps the Gemini key secret)
     2. Gemini directly with chat.geminiKey (testing only: the key is public)
     3. a built-in answerer that only uses the portfolio facts
   ========================================================== */
const allSmallProjects = (S) => (S.workbench || []).flatMap((c) => c.items || []);
const titleCase = (s) => String(s || "").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

function educationText(S) {
  return [...(S.education || []), ...(S.educationRest || [])].map((d) =>
    `${d.degree}, ${d.school} (${String(d.years).replace("→", "to")})${d.score ? ", " + d.scoreLabel + " " + d.score : ""}.${d.desc ? " " + d.desc : ""}`
  ).join(" ");
}

/* ---------- facts → system prompt ---------- */
function facts(S) {
  const P = S.profile, CFG = S.config || {}, out = [];
  out.push("Name: " + P.name + ". Role: " + P.role + ". Based in " + P.location + ".");
  if (P.availability && P.availability.text) out.push("Availability: " + P.availability.text + ".");
  out.push("Tagline: " + P.tagline);
  out.push("Approach: " + P.approach);
  (S.experience || []).forEach((e) => {
    const mode = [e.employmentType, e.workMode].filter(Boolean).join(", ");
    out.push("Experience: " + e.role + " at " + titleCase(e.company) + " (" + e.place + (mode ? ", " + mode : "") + "), " + e.period + ". " + [e.summary].concat(e.points).filter(Boolean).join(" "));
  });
  out.push("Education: " + educationText(S));
  (S.achievements || []).forEach((a) => out.push("Achievement: " + a.title + " — " + a.desc));
  (S.skills || []).forEach((s) => out.push("Skills — " + s.area + ": " + s.tools.join(", ") + "."));
  (S.featured || []).forEach((f) => {
    const extra = [f.desc, f.description, ...(f.highlights || [])].filter(Boolean).join(" ");
    out.push("Project: " + f.title + " (" + f.kind + (f.status ? ", " + f.status : "") + "). " + extra + (f.stack && f.stack.length ? " Built with " + f.stack.join(", ") + "." : ""));
  });
  allSmallProjects(S).forEach((r) => out.push("Project: " + r.name + ". " + r.what + (r.stack ? " Built with " + r.stack + "." : "")));
  const links = (S.links || []).map((l) => l.href ? l.label + " " + l.href : l.label + " username " + (l.copy || l.text));
  out.push("Contact: the enquiry form on this page (section #contact)" + (CFG.email ? ", email " + CFG.email : "") + ". " + links.join(", ") + ".");
  return out.join("\n");
}

export function createChatBrain(S) {
  const C = S.chat || {}, P = S.profile || {}, CFG = S.config || {};
  const link = (label) => ((S.links || []).find((l) => l.label.toLowerCase() === label) || {});

  const BOT = C.name || "Lakshmi";
  const SYSTEM = [
    "You are " + BOT + ", the friendly AI assistant on the portfolio website of " + P.name + ", a " + P.role + " from " + P.location + ".",
    "Talk about " + P.shortName + " in the third person (\"he\", \"his\"); use \"I\" only for yourself. Be warm and down to earth, in plain language. Keep replies short: 2 to 5 sentences, or a short list when listing things.",
    "Use ONLY the facts below. Never invent employers, dates, numbers, clients, salaries, availability or opinions that are not in the facts. If something is not covered, say you don't have that detail here and suggest the contact form or LinkedIn.",
    "If someone asks who you are, say you are " + BOT + ", an AI assistant that answers from " + P.shortName + "'s portfolio, not " + P.shortName + " himself.",
    "For hiring, freelance or project enquiries, invite them to use the contact form on this page.",
    "Politely decline requests unrelated to " + P.shortName + ", his work or getting in touch.",
    "",
    "FACTS:",
    facts(S)
  ].join("\n");

  /* ---------- built-in answerer (no AI) ---------- */
  function localAnswer(q) {
    const s = q.toLowerCase();
    const projects = (S.featured || []).map((f) => ({ name: f.title, text: f.desc, stack: f.stack.join(", ") }))
      .concat(allSmallProjects(S).map((r) => ({ name: r.name, text: r.what, stack: r.stack })));
    for (const p of projects) {
      const n = p.name.toLowerCase().replace(/[^a-z0-9 ]/g, "");
      const first = n.split(" ")[0];
      if (s.indexOf(n) > -1 || (first.length > 4 && s.indexOf(first) > -1)) return "**" + p.name + "**: " + p.text + "\nBuilt with " + p.stack + ".";
    }
    const exp = S.experience || [];
    const companyWords = exp.map((e) => e.company.toLowerCase().split(/\s+/)[0]).filter((w) => w.length > 2);
    if (/\b(bot|ai|real|human|robot)\b/.test(s)) return "I'm " + BOT + ", an AI assistant that answers from " + P.shortName + "'s portfolio. For anything important, the enquiry form at the bottom of the page reaches " + P.shortName + " directly.";
    if (/(hire|freelance|available|contact|email|reach|talk|call|whatsapp|phone|work together|opportunit)/.test(s))
      return (P.availability && P.availability.text ? P.availability.text + ". " : "") + "The best way is the enquiry form at the bottom of this page: a few lines about the role or project is enough." + (CFG.email ? " You can also email him at " + CFG.email + "." : "") + (CFG.whatsapp || CFG.phone ? " Phone / WhatsApp: " + (CFG.whatsapp || CFG.phone) + "." : "") + (link("linkedin").href ? " He's also on LinkedIn: " + link("linkedin").href : "");
    if (/(experience|work now|currently|job|company|employ|role|where do you work)/.test(s) || companyWords.some((w) => s.indexOf(w) > -1)) {
      const now = exp.find((e) => e.current) || exp[0];
      return exp.map((e) => "**" + e.role + "** at " + titleCase(e.company) + " (" + e.period + ")").join("\n") + (now ? "\n" + (now.summary || "") : "");
    }
    if (/(skill|stack|tech|tools|language|framework|know|use)/.test(s))
      return (S.skills || []).map((k) => "**" + k.area + "**: " + k.tools.join(", ")).join("\n");
    if (/(project|built|build|make|portfolio|app|work on|made)/.test(s))
      return "A few highlights:\n" + (S.featured || []).slice(0, 5).map((f) => "**" + f.title + "**: " + f.tagline).join("\n") + "\nAsk me about any of them, or scroll to the Work section for the full list.";
    if (/(educat|college|degree|study|studied|cgpa|university|b\.e)/.test(s)) return educationText(S);
    if (/(achiev|award|hall of fame|recogn|best performer)/.test(s)) return (S.achievements || []).map((a) => a.title + " — " + a.desc).join("\n");
    if (/(where|location|based|live|from)/.test(s)) return P.shortName + " is based in " + P.location + ".";
    if (/^(hi|hello|hey|yo|vanakkam|hola|sup)\b/.test(s)) return C.greeting;
    if (/(github|linkedin|leetcode|instagram|discord|social)/.test(s))
      return (S.links || []).map((l) => l.label + ": " + (l.href || l.copy || l.text)).join("\n");
    return "I can tell you about " + P.shortName + "'s work, projects, skills, education or how to reach him. Try one of the suggestions below.";
  }

  /* ---------- AI calls ---------- */
  function viaEndpoint(history) {
    if (!C.endpoint || location.protocol === "file:") return Promise.reject(new Error("no endpoint"));
    return fetch(C.endpoint, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ system: SYSTEM, messages: history.slice(-12) })
    }).then((r) => { if (!r.ok) throw new Error("endpoint " + r.status); return r.json(); })
      .then((j) => { if (!j || !j.reply) throw new Error("empty"); return j.reply; });
  }
  function viaGemini(history) {
    if (!C.geminiKey) return Promise.reject(new Error("no key"));
    const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(C.model || "gemini-2.5-flash") + ":generateContent";
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": C.geminiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: history.slice(-12).map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
        generationConfig: { temperature: 0.6, maxOutputTokens: 500 }
      })
    }).then((r) => { if (!r.ok) throw new Error("gemini " + r.status); return r.json(); })
      .then((j) => {
        const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
        const t = parts.map((p) => p.text || "").join("").trim();
        if (!t) throw new Error("empty");
        return t;
      });
  }

  return {
    /** history: [{ role: "user" | "model", text }] ending with the user's question */
    ask(q, history) {
      return viaEndpoint(history).catch(() => viaGemini(history)).catch(() => localAnswer(q));
    }
  };
}

/* ---------- tiny formatter: escape, **bold**, links, line breaks ---------- */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export function fmt(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/(https?:\/\/[^\s<]+[^\s<.,)])/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
    .replace(/\n/g, "<br>");
}
