/* ==========================================================
   DATA SOURCE — static or dynamic
     static  : the content in ./portfolio.js is bundled into the build.
     dynamic : the content is fetched from VITE_API_URL when the page loads,
               adapted if it uses the Vercel /api/portfolio schema, and merged
               over ./portfolio.js (so partial responses always work).
   Pick one with VITE_DATA_MODE (see .env, .env.static, .env.dynamic).
   ========================================================== */
import fallback from "./portfolio.js";
import { SKILL_ICONS } from "./icons.js";

const ENV = (typeof import.meta !== "undefined" && import.meta.env) || {};

export const DATA_MODE = (ENV.VITE_DATA_MODE || "static").toLowerCase() === "dynamic" ? "dynamic" : "static";
const API_URL = ENV.VITE_API_URL || "";
const USE_FALLBACK = String(ENV.VITE_API_FALLBACK ?? "true") !== "false";
const TIMEOUT_MS = Number(ENV.VITE_API_TIMEOUT || 10000);

/* where the enquiry form posts: VITE_CONTACT_URL, or /api/contact on the same server as VITE_API_URL.
   That endpoint saves the enquiry to the database and emails it. Used in static and dynamic mode. */
function contactUrl() {
  if (ENV.VITE_CONTACT_URL) return ENV.VITE_CONTACT_URL;
  if (!API_URL) return "";
  try {
    return new URL("/api/contact", API_URL).href;
  } catch {
    return "";
  }
}
const CONTACT_URL = contactUrl();

const isObj = (v) => Boolean(v && typeof v === "object" && !Array.isArray(v));
const norm = (s) => String(s || "").trim().toLowerCase();
const stripStars = (s) => String(s || "").replace(/\*/g, "").trim();
const stripRich = (s) => String(s || "").replace(/(==(.+?)==|\[\[(.+?)\]\]|\*\*(.+?)\*\*)/g, (_, __, a, b, c) => a ?? b ?? c);

/* objects merge key by key; arrays and plain values from the API replace the default */
function merge(base, over) {
  if (!isObj(base) || !isObj(over)) return over === undefined || over === null ? base : over;
  const out = { ...base };
  for (const k of Object.keys(over)) out[k] = merge(base[k], over[k]);
  return out;
}

/* asset paths in the data are relative to /public; make them work under any base URL */
function resolveAsset(p) {
  if (!p || /^(https?:|data:|blob:|\/\/)/.test(p)) return p;
  return (ENV.BASE_URL || "./") + p.replace(/^\.?\//, "");
}

function splitStarAccent(str, defaultTitle = "", defaultNeon = "") {
  const s = String(str || "").trim();
  if (!s) return { title: defaultTitle, titleNeon: defaultNeon };
  const m = s.match(/^(.*?)\*(.+?)\*(.*)$/);
  if (!m) return { title: s, titleNeon: "" };
  const before = m[1].trim();
  const accent = (m[2] + m[3]).trim();
  return { title: before || accent, titleNeon: before ? accent : "" };
}

function dedupeLinks(links) {
  if (!Array.isArray(links) || !links.length) return [];
  const byHref = new Map();
  const rank = (label) => {
    const l = norm(label);
    if (l.includes("download") || l.includes("apk")) return 5;
    if (l.includes("live demo")) return 4;
    if (l.includes("live") || l.includes("web") || l === "npm") return 3;
    if (l.includes("github")) return 2;
    return 1;
  };
  for (const item of links) {
    if (!item || !item.href) continue;
    const key = String(item.href).trim().replace(/\/+$/, "").toLowerCase();
    const prev = byHref.get(key);
    if (!prev || rank(item.label) > rank(prev.label)) {
      byHref.set(key, {
        label: item.label || "Link",
        href: String(item.href).trim(),
        primary: Boolean(item.primary || (prev && prev.primary))
      });
    }
  }
  const out = Array.from(byHref.values());
  if (out.length && !out.some((l) => l.primary)) out[0].primary = true;
  return out;
}

function extractHandle(href, fallbackLabel) {
  if (!href) return fallbackLabel || "";
  try {
    const u = new URL(href);
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
    return u.hostname.replace(/^www\./, "");
  } catch {
    return fallbackLabel || href;
  }
}

function inferIcon(label, href) {
  const s = norm(label) + " " + norm(href);
  if (s.includes("linkedin")) return "linkedin";
  if (s.includes("github")) return "github";
  if (s.includes("leetcode")) return "leetcode";
  if (s.includes("instagram")) return "instagram";
  if (s.includes("discord")) return "discord";
  return "";
}

const SKILL_SPRITE_CYCLE = ["screen", "stack", "phone", "server", "db", "key", "terminal", "rocket", "pen"];
function inferSkillSprite(areaName, idx, fallbackSkills) {
  const key = norm(areaName);
  const found = (fallbackSkills || []).find((s) => norm(s.area) === key);
  if (found && found.sprite) return found.sprite;
  if (/front|ui|web/.test(key)) return "screen";
  if (/state|redux|store/.test(key)) return "stack";
  if (/mobile|native|ios|android/.test(key)) return "phone";
  if (/back|server|api/.test(key)) return "server";
  if (/data|db|sql|mongo/.test(key)) return "db";
  if (/auth|sec|pay|integ/.test(key)) return "key";
  if (/desk|cli|tool|script/.test(key)) return "terminal";
  if (/deliver|devop|deploy|git|cloud/.test(key)) return "rocket";
  if (/design|figma|ux/.test(key)) return "pen";
  return SKILL_SPRITE_CYCLE[idx % SKILL_SPRITE_CYCLE.length];
}

const KEY_CAP_PALETTE = ["#3BFF5B", "#FFE98A", "#FFFFFF", "#111110", "#F6F3E4"];
const ICON_SLUG_ALIASES = {
  "next.js": "nextdotjs",
  "nextjs": "nextdotjs",
  "node.js": "nodedotjs",
  "nodejs": "nodedotjs",
  "socket.io": "socketdotio",
  "socketio": "socketdotio",
  "html": "html5",
  "css": "css3",
  "tailwind css": "tailwindcss",
  "redux toolkit": "redux",
  "jwt": "jsonwebtokens",
  "google apps script": "googleappsscript"
};

function shortKeyText(tool) {
  const t = String(tool || "").trim();
  if (t.length <= 7) return t.toUpperCase();
  const words = t.split(/[\s/-]+/).filter(Boolean);
  if (words.length >= 2) {
    const abbr = words.map((w) => w[0]).join("").toUpperCase();
    if (abbr.length >= 2 && abbr.length <= 6) return abbr;
  }
  return t.slice(0, 6).toUpperCase();
}

function buildKeyboard(skills, fallbackKeyboard) {
  const fbByTool = new Map((fallbackKeyboard || []).map((k) => [norm(k.tool), k]));
  const seen = new Set();
  const keys = [];
  let colorIdx = 0;

  for (const area of skills || []) {
    for (const tool of area.tools || []) {
      const k = norm(tool);
      if (!k || seen.has(k)) continue;
      seen.add(k);

      const matched = fbByTool.get(k);
      if (matched) {
        keys.push({ ...matched, tool });
        continue;
      }

      const alias = ICON_SLUG_ALIASES[k] || k.replace(/[^a-z0-9]/g, "");
      if (SKILL_ICONS[alias]) {
        keys.push({ tool, icon: alias, cap: KEY_CAP_PALETTE[colorIdx++ % KEY_CAP_PALETTE.length] });
      } else {
        keys.push({ tool, text: shortKeyText(tool), cap: KEY_CAP_PALETTE[colorIdx++ % KEY_CAP_PALETTE.length] });
      }
    }
  }
  return keys.length ? keys : fallbackKeyboard;
}

const PROJECT_TONES = ["neon", "ink", "butter", "white"];
function inferProjectSprite(p) {
  const s = norm([p.slug, p.title, p.category].join(" "));
  if (/cardio|run|route|map|track/.test(s)) return "route";
  if (/water|hydrat|drop|kombucha|drink|cafe/.test(s)) return "drop";
  if (/image|optim|compress|npm|package/.test(s)) return "compress";
  if (/bot|telegram|insta|chat|prompt/.test(s)) return "chat";
  if (/health|mental|heart|mind|soul|well/.test(s)) return "heart";
  if (/school|college|edu|campus|achariya|teach|heguru|miway/.test(s)) return "school";
  if (/extens|browser|reload|tool|uptime/.test(s)) return "terminal";
  if (/backend|server|api/.test(s)) return "server";
  if (/mobile|app/.test(s)) return "phone";
  if (/commerce|cheese|store|shop|win|partner/.test(s)) return "rocket";
  return "screen";
}

function inferCategorySprite(heading) {
  const s = norm(heading);
  if (/business|brand|college|school/.test(s)) return "school";
  if (/portfolio|design/.test(s)) return "pen";
  if (/early|practice|learn|start/.test(s)) return "cap";
  if (/mobile/.test(s)) return "phone";
  return "screen";
}

function parseScore(raw) {
  const s = String(raw || "").trim();
  if (!s) return { scoreLabel: "", score: "", scorePercent: 0 };
  const cgpa = s.match(/cgpa\s*[:\-]?\s*([\d.]+)/i);
  if (cgpa) {
    const val = parseFloat(cgpa[1]) || 0;
    return { scoreLabel: "CGPA", score: cgpa[1], scorePercent: val <= 10 ? +(val * 10).toFixed(1) : val };
  }
  const pct = s.match(/([\d.]+)\s*%/);
  if (pct) {
    return { scoreLabel: "SCORE", score: pct[1] + "%", scorePercent: parseFloat(pct[1]) || 0 };
  }
  const num = parseFloat(s);
  return { scoreLabel: "SCORE", score: s, scorePercent: Number.isFinite(num) ? (num <= 10 ? num * 10 : num) : 0 };
}

function buildAchievements(remote, base) {
  if (Array.isArray(remote.achievements)) return remote.achievements;
  if (isObj(remote.recognition) && remote.recognition.text) {
    const text = String(remote.recognition.text).trim();
    const yearMatch = text.match(/\b(19|20)\d{2}\b/);
    const year = yearMatch ? yearMatch[0] : "";
    const parts = text.replace(/\.$/, "").split(/,\s*/);
    const title = parts.length > 1 ? parts.slice(1).join(", ") : parts[0];
    const org = parts.length > 1 ? parts[0] : (remote.recognition.heading || "Recognition");
    return [
      {
        sprite: "trophy",
        year: year || "★",
        org,
        title,
        desc: text
      }
    ];
  }
  return base.achievements;
}

function formatArcText(role) {
  const words = String(role || "").trim().toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return words[0] || "FULL STACK ✦ DEVELOPER";
  const mid = Math.ceil(words.length / 2);
  return words.slice(0, mid).join(" ") + " ✦ " + words.slice(mid).join(" ");
}

function formatLogo(site, fallbackLogo) {
  const first = String(site.firstName || "").trim();
  const full = String(site.name || "").trim();
  if (!first) return fallbackLogo;
  const parts = full.split(/\s+/).filter(Boolean);
  const last = parts.length > 1 ? parts[parts.length - 1].replace(/\.$/, "") : "";
  const lastInitial = last ? last[0] : "";
  return (first + (lastInitial ? " " + lastInitial : "")).toUpperCase();
}

function extractCity(location, fallbackCity) {
  const s = String(location || "").trim();
  if (!s) return fallbackCity;
  return s.split(/\s+and\s+|,/i)[0].trim() || fallbackCity;
}

function formatHeroStatement(tagline, fallbackStatement) {
  const t = String(tagline || "").trim();
  if (!t) return fallbackStatement;
  if (norm(t) === norm(stripRich(fallbackStatement))) return fallbackStatement;
  return t;
}

function emphasizeMotto(paragraph) {
  const s = String(paragraph || "").trim();
  if (!s || /\*\*|==|\[\[/.test(s)) return s;
  const idx = s.indexOf(": ");
  if (idx > 0 && idx < s.length - 4) {
    return s.slice(0, idx + 2) + "**" + s.slice(idx + 2) + "**";
  }
  return s;
}

function isVercelPortfolioSchema(remote) {
  return isObj(remote) && (
    isObj(remote.site) ||
    Array.isArray(remote.projects) ||
    Array.isArray(remote.archive) ||
    Array.isArray(remote.jobs) ||
    isObj(remote.about) ||
    (isObj(remote.education) && !Array.isArray(remote.education))
  );
}

/**
 * Adapts the live API response (https://sabarikportfolio.vercel.app/api/portfolio)
 * OR a native portfolio.js-shaped JSON object into the exact structure consumed by all components.
 */
export function adaptPortfolio(remote, base = fallback) {
  if (!isObj(remote)) return base;
  if (!isVercelPortfolioSchema(remote)) return merge(base, remote);

  const site = isObj(remote.site) ? remote.site : {};
  const apiHero = isObj(remote.hero) ? remote.hero : {};
  const apiAbout = isObj(remote.about) ? remote.about : {};
  const apiSections = isObj(remote.sections) ? remote.sections : {};
  const apiContact = isObj(remote.contact) ? remote.contact : {};
  const apiFooter = isObj(remote.footer) ? remote.footer : {};

  // --- profile & meta ---
  const heroNameArr = Array.isArray(apiHero.name) ? apiHero.name.filter(Boolean) : [];
  const fullName = site.name || heroNameArr.join(" ") || base.profile.name;
  const shortName = site.firstName || heroNameArr[0] || base.profile.shortName;
  const firstName = (heroNameArr[0] || shortName || base.profile.firstName).toUpperCase();
  const restName = (
    heroNameArr.length > 1
      ? heroNameArr.slice(1).join(" ")
      : fullName.replace(new RegExp("^" + shortName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*", "i"), "")
  ).toUpperCase() || base.profile.restName;

  const role = site.role || base.profile.role;
  const location = site.location || base.profile.location;
  const tagline = apiHero.tagline || base.profile.tagline;
  const paragraphs = Array.isArray(apiAbout.paragraphs) ? apiAbout.paragraphs.filter(Boolean) : [];
  const approachText = paragraphs.length ? paragraphs[paragraphs.length - 1] : base.profile.approach;
  const city = extractCity(location, base.profile.city);

  const meta = {
    ...base.meta,
    title: fullName && role ? `${fullName} — ${role}` : base.meta.title,
    description: site.description || base.meta.description,
    logo: formatLogo(site, base.meta.logo),
    initials: site.initials || base.meta.initials
  };

  const config = {
    ...base.config,
    email: site.email !== undefined ? String(site.email || "") : base.config.email,
    phone: site.phone !== undefined ? String(site.phone || "") : base.config.phone,
    whatsapp: site.whatsapp !== undefined ? String(site.whatsapp || "") : base.config.whatsapp
  };

  const profile = {
    ...base.profile,
    name: fullName,
    shortName,
    firstName,
    restName,
    role,
    location,
    city,
    tagline,
    approach: approachText,
    avatar: site.avatar || base.profile.avatar,
    portrait: site.portrait || site.avatar || base.profile.portrait,
    resume: site.resume || null,
    availability: isObj(site.availability) ? site.availability : null,
    url: site.url || ""
  };

  // --- nav ---
  const defaultNav = [
    { id: "work", href: "#work", label: "Work" },
    { id: "skills", href: "#skills", label: "Skills" },
    { id: "experience", href: "#experience", label: "Experience" },
    { id: "education", href: "#education", label: "Education" },
    { id: "contact", href: "#contact", label: "Contact" }
  ];
  const nav = Array.isArray(site.nav) && site.nav.length
    ? site.nav
      .filter((n) => n && n.href && n.href !== "#top")
      .map((n) => ({ id: String(n.href).replace(/^#/, ""), href: n.href, label: n.label }))
    : defaultNav;

  // --- hero ---
  const heroCtas = Array.isArray(apiHero.ctas) && apiHero.ctas.length
    ? apiHero.ctas.map((c, idx) => ({
      label: c.label,
      href: c.href || (idx === 0 ? "#work" : "#contact"),
      solid: c.solid !== undefined ? Boolean(c.solid) : idx === 0
    }))
    : [
      { label: base.hero.primaryCta, href: "#work", solid: true },
      { label: base.hero.secondaryCta, href: "#contact", solid: false }
    ];

  const hero = {
    ...base.hero,
    hi: apiHero.hi || base.hero.hi,
    statement: formatHeroStatement(tagline, base.hero.statement),
    primaryCta: heroCtas[0]?.label || base.hero.primaryCta,
    secondaryCta: heroCtas[1]?.label || base.hero.secondaryCta,
    ctas: heroCtas,
    meta: apiHero.where || `${role} · ${location}`,
    arcText: formatArcText(role)
  };

  // --- marquee & mottos ---
  const headingLines = Array.isArray(apiAbout.heading) ? apiAbout.heading.filter(Boolean) : [];
  const mottos = headingLines.length
    ? headingLines.map((line) => String(line).replace(/[.,;]+$/, "").trim())
    : base.marquee.mottos;
  const marqueeTech = Array.isArray(remote.marquee) && remote.marquee.length
    ? remote.marquee
    : (Array.isArray(remote.ringWords) && remote.ringWords.length ? remote.ringWords : base.marquee.tech);

  const marquee = {
    tech: marqueeTech,
    mottos
  };

  // --- approach (about) ---
  const approach = {
    ...base.approach,
    label: apiAbout.kicker || base.approach.label,
    lead: paragraphs[0] || base.approach.lead,
    columns: paragraphs.length > 1
      ? paragraphs.slice(1).map((p, i, arr) => (i === arr.length - 1 ? emphasizeMotto(p) : p))
      : base.approach.columns,
    stats: Array.isArray(apiAbout.stats) ? apiAbout.stats : base.approach.stats
  };

  // --- skills & 3D keyboard ---
  const skills = Array.isArray(remote.skills) && remote.skills.length
    ? remote.skills.map((area, i) => {
      const tools = Array.isArray(area.tools) && area.tools.length
        ? area.tools
        : (Array.isArray(area.items) ? area.items.map((it) => it.name).filter(Boolean) : []);
      return {
        area: area.area,
        sprite: area.sprite || inferSkillSprite(area.area, i, base.skills),
        tools,
        items: Array.isArray(area.items) ? area.items : []
      };
    })
    : base.skills;

  const keyboard = buildKeyboard(skills, base.keyboard);

  // --- featured projects (from remote.projects) ---
  const fbFeaturedByTitle = new Map((base.featured || []).map((f) => [norm(f.title), f]));
  const featured = Array.isArray(remote.projects) && remote.projects.length
    ? remote.projects.map((p, i) => {
      const fb = fbFeaturedByTitle.get(norm(p.title));
      const screenshots = Array.isArray(p.screenshots)
        ? p.screenshots.filter((s) => s && s.url).map((s) => ({ url: s.url, caption: s.caption || "" }))
        : [];
      const cover = p.image || (screenshots[0] && screenshots[0].url) || "";
      const taglineParts = [];
      if (p.company && norm(p.company) !== norm(p.title)) taglineParts.push(p.company);
      if (p.period) taglineParts.push(p.period);
      const derivedTagline = fb?.tagline || taglineParts.join(" · ") || p.role || p.category || "";

      return {
        slug: p.slug || "",
        kind: p.category || fb?.kind || (p.kind === "professional" ? "Client project" : "Project"),
        status: p.status || p.period || fb?.status || (p.kind === "professional" ? "Production" : "Personal"),
        title: p.title,
        tagline: derivedTagline,
        sprite: fb?.sprite || inferProjectSprite(p),
        tone: fb?.tone || PROJECT_TONES[i % PROJECT_TONES.length],
        accent: p.accent || "",
        image: cover,
        screenshots,
        desc: p.summary || p.description || fb?.desc || "",
        description: p.description && p.description !== p.summary ? p.description : "",
        highlights: Array.isArray(p.highlights) ? p.highlights.filter(Boolean) : [],
        stack: Array.isArray(p.tags) ? p.tags.filter(Boolean) : (fb?.stack || []),
        links: dedupeLinks(p.links),
        company: p.company || "",
        companyUrl: p.companyUrl || "",
        companyLogo: p.companyLogo || "",
        period: p.period || "",
        projectKind: p.kind || ""
      };
    })
    : base.featured;

  // --- workbench categories (from remote.archive) ---
  const fbBenchByTitle = new Map((base.workbench || []).map((c) => [norm(c.title).replace(/&/g, "and"), c]));
  const workbench = Array.isArray(remote.archive) && remote.archive.length
    ? remote.archive.map((group) => {
      const fb = fbBenchByTitle.get(norm(group.heading).replace(/&/g, "and"));
      const items = (group.items || []).map((it) => {
        const proj = isObj(it.project) ? it.project : {};
        const rawLinks = Array.isArray(it.links) && it.links.length ? it.links : proj.links;
        return {
          name: it.title || it.name || proj.title || "",
          what: it.what || proj.summary || "",
          stack: it.stack || (Array.isArray(proj.tags) ? proj.tags.join(", ") : ""),
          links: dedupeLinks(rawLinks),
          period: proj.period || "",
          company: proj.company || "",
          companyLogo: proj.companyLogo || "",
          image: proj.image || ""
        };
      });
      return {
        title: group.heading || group.title || "",
        note: group.note || fb?.note || "",
        sprite: group.sprite || fb?.sprite || inferCategorySprite(group.heading),
        items
      };
    })
    : base.workbench;

  // --- experience (from remote.jobs) ---
  const experience = Array.isArray(remote.jobs) && remote.jobs.length
    ? remote.jobs.map((job, i, arr) => ({
      save: "SAVE_" + String(arr.length - i).padStart(2, "0"),
      period: job.period || "",
      current: Boolean(job.current),
      role: job.role || "",
      company: String(job.company || "").toUpperCase(),
      companyName: job.company || "",
      companyUrl: job.companyUrl || "",
      place: job.place || "",
      employmentType: job.employmentType || "",
      workMode: job.workMode || "",
      summary: job.summary || "",
      points: Array.isArray(job.points) ? job.points : [],
      skills: Array.isArray(job.skills) ? job.skills : [],
      logo: job.logo || null
    }))
    : base.experience;

  // --- education (from remote.education.{ featured, rest }) ---
  const mapEduItem = (item) => {
    const parsed = parseScore(item.score);
    return {
      sprite: "cap",
      years: String(item.period || "").replace(/\s*[–-]\s*/, " → "),
      degree: item.title || item.degree || "",
      school: item.institution || item.school || "",
      desc: item.text || item.desc || "",
      logo: item.logo || "",
      scoreLabel: parsed.scoreLabel,
      score: parsed.score,
      scorePercent: parsed.scorePercent
    };
  };

  let education = base.education;
  let educationRest = [];
  if (isObj(remote.education)) {
    const feat = Array.isArray(remote.education.featured) ? remote.education.featured.map(mapEduItem) : [];
    const rest = Array.isArray(remote.education.rest) ? remote.education.rest.map(mapEduItem) : [];
    education = feat.length ? feat : rest.slice(0, 1);
    educationRest = feat.length ? rest : rest.slice(1);
  } else if (Array.isArray(remote.education)) {
    education = remote.education;
  }

  // --- achievements / recognition ---
  const achievements = buildAchievements(remote, base);
  const recognitionHeading = isObj(remote.recognition) && remote.recognition.heading
    ? remote.recognition.heading
    : "Achievements";

  // --- links / socials ---
  const links = Array.isArray(site.socials) && site.socials.length
    ? site.socials.filter((s) => s && (s.href || s.copy)).map((s) => ({
      label: s.label,
      text: s.text || extractHandle(s.href, s.label),
      href: s.href || "",
      copy: s.copy || "",
      icon: s.icon || inferIcon(s.label, s.href),
      footerOnly: Boolean(s.footerOnly)
    }))
      // keep built-in links (e.g. Instagram, Discord) the API does not send
      .concat(base.links.filter((b) => !site.socials.some((s) => s && String(s.label || "").toLowerCase() === b.label.toLowerCase())))
    : base.links;

  // --- sections & contact ---
  const contactHead = splitStarAccent(
    apiContact.heading,
    base.sections.contact.title,
    base.sections.contact.titleNeon
  );

  const sections = {
    work: {
      ...base.sections.work,
      label: apiSections.work?.kicker || base.sections.work.label,
      title: stripStars(apiSections.work?.heading) || base.sections.work.title,
      sub: apiSections.work?.lead ?? base.sections.work.sub
    },
    bench: {
      ...base.sections.bench,
      label: apiSections.moreWork?.kicker || base.sections.bench.label,
      heading: stripStars(apiSections.moreWork?.heading) || base.sections.bench.heading,
      sub: apiSections.moreWork?.lead || ""
    },
    skills: {
      ...base.sections.skills,
      label: apiSections.skills?.kicker || base.sections.skills.label,
      title: stripStars(apiSections.skills?.heading) || base.sections.skills.title,
      sub: apiSections.skills?.lead ?? base.sections.skills.sub
    },
    experience: {
      ...base.sections.experience,
      label: apiSections.experience?.kicker || base.sections.experience.label,
      title: stripStars(apiSections.experience?.heading) || base.sections.experience.title,
      sub: apiSections.experience?.lead ?? base.sections.experience.sub
    },
    education: {
      ...base.sections.education,
      label: apiSections.education?.kicker || base.sections.education.label,
      title: stripStars(apiSections.education?.heading) || base.sections.education.title,
      sub: apiSections.education?.lead || "",
      recognitionLabel: recognitionHeading
    },
    contact: {
      ...base.sections.contact,
      label: apiContact.kicker || base.sections.contact.label,
      title: contactHead.title,
      titleNeon: contactHead.titleNeon,
      sub: apiContact.intro ?? base.sections.contact.sub,
      topics: Array.isArray(apiContact.topics) && apiContact.topics.length ? apiContact.topics : base.sections.contact.topics,
      button: apiContact.button || "Send message",
      sent: apiContact.sent || "Thanks, your message is in. I'll get back to you soon.",
      failed: apiContact.failed || "That didn't go through. Please try again, or email me directly.",
      directHeading: apiContact.directHeading || "Reach me directly",
      form: {
        nameLabel: "Your name",
        namePlaceholder: "What should I call you?",
        emailLabel: "Email",
        emailPlaceholder: "Where can I reply?",
        phoneLabel: "Phone or WhatsApp",
        phonePlaceholder: "If you'd rather talk",
        topicLabel: "What's this about?",
        messageLabel: "Message",
        messagePlaceholder: "Tell me a little about what you need",
        ...(isObj(apiContact.form) ? apiContact.form : {})
      }
    }
  };

  // --- footer ---
  const footerWords = headingLines.length
    ? headingLines.map((line) => String(line).replace(/[,]+$/, ".").toUpperCase())
    : base.footer.words;
  const footer = {
    ...base.footer,
    words: footerWords,
    wordsLabel: headingLines.length ? headingLines.join(" ") : base.footer.wordsLabel,
    credit: apiFooter.line || base.footer.credit
  };

  // --- chat ---
  const topProjectTitle = featured[0]?.title || "Cardigo";
  const chat = {
    ...base.chat,
    name: "Lakshmi",
    title: "ask-lakshmi.ai",
    hint: "Ask **Lakshmi** anything",
    greeting: `Hi! I'm Lakshmi, ${shortName}'s AI assistant. Ask me about his work, projects, skills or how to reach him.`,
    suggestions: [
      `What does ${shortName} build?`,
      "Where does he work now?",
      "What's his tech stack?",
      `Tell me about ${topProjectTitle}`,
      `How can I hire ${shortName}?`
    ]
  };

  return {
    ...base,
    source: remote.source || "api",
    meta,
    config,
    chat,
    profile,
    nav,
    hero,
    marquee,
    ringWords: Array.isArray(remote.ringWords) ? remote.ringWords : [],
    approach,
    sections,
    experience,
    education,
    educationRest,
    achievements,
    links,
    footer,
    skills,
    keyboard,
    featured,
    workbench
  };
}

function finish(data) {
  const profile = {
    ...data.profile,
    portraitUrl: resolveAsset(data.profile.portrait),
    avatarUrl: resolveAsset(data.profile.avatar)
  };
  const featured = (data.featured || []).map((p) => ({
    ...p,
    image: resolveAsset(p.image),
    screenshots: (p.screenshots || []).map((s) => ({ ...s, url: resolveAsset(s.url) }))
  }));
  const nav = Array.isArray(data.nav) && data.nav.length
    ? data.nav
    : [
      { id: "work", href: "#work", label: "Work" },
      { id: "skills", href: "#skills", label: "Skills" },
      { id: "experience", href: "#experience", label: "Experience" },
      { id: "education", href: "#education", label: "Education" },
      { id: "contact", href: "#contact", label: "Contact" }
    ];
  return {
    ...data,
    config: { ...data.config, contactEndpoint: (data.config && data.config.contactEndpoint) || CONTACT_URL },
    profile,
    featured,
    nav,
    educationRest: data.educationRest || [],
    clickSoundUrl: resolveAsset("assets/sounds/key-click.wav")
  };
}

async function fetchPortfolio() {
  if (!API_URL) throw new Error("VITE_API_URL is empty");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API_URL, { headers: { Accept: "application/json" }, signal: ctrl.signal });
    if (!res.ok) throw new Error("API responded " + res.status);
    const json = await res.json();
    // accept either the portfolio object itself or { data: portfolio }
    const body = isObj(json) && isObj(json.data) ? json.data : json;
    if (!isObj(body)) throw new Error("API did not return an object");
    return body;
  } finally {
    clearTimeout(timer);
  }
}

/** Resolves to { data, mode, source } — source is "static", "api" or "fallback". */
export async function loadPortfolio() {
  if (DATA_MODE === "static") return { data: finish(fallback), mode: DATA_MODE, source: "static" };
  try {
    const remote = await fetchPortfolio();
    return { data: finish(adaptPortfolio(remote, fallback)), mode: DATA_MODE, source: "api" };
  } catch (err) {
    if (!USE_FALLBACK) throw err;
    console.warn("[portfolio] API failed, showing the built-in content instead:", err.message);
    return { data: finish(fallback), mode: DATA_MODE, source: "fallback" };
  }
}
