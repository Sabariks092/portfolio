/* ==========================================================
   DATA SOURCE — static or dynamic
     static  : the content in ./portfolio.js is bundled into the build.
     dynamic : the content is fetched from VITE_API_URL when the page loads
               and merged over ./portfolio.js (so a partial response is fine).
   Pick one with VITE_DATA_MODE (see .env, .env.static, .env.dynamic).
   ========================================================== */
import fallback from "./portfolio.js";

export const DATA_MODE = (import.meta.env.VITE_DATA_MODE || "static").toLowerCase() === "dynamic" ? "dynamic" : "static";
const API_URL = import.meta.env.VITE_API_URL || "";
const USE_FALLBACK = String(import.meta.env.VITE_API_FALLBACK ?? "true") !== "false";
const TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT || 8000);

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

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
  return import.meta.env.BASE_URL + p.replace(/^\.?\//, "");
}
function finish(data) {
  const profile = { ...data.profile, portraitUrl: resolveAsset(data.profile.portrait), avatarUrl: resolveAsset(data.profile.avatar) };
  return { ...data, profile, clickSoundUrl: resolveAsset("assets/sounds/key-click.wav") };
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
    return { data: finish(merge(fallback, remote)), mode: DATA_MODE, source: "api" };
  } catch (err) {
    if (!USE_FALLBACK) throw err;
    console.warn("[portfolio] API failed, showing the built-in content instead:", err.message);
    return { data: finish(fallback), mode: DATA_MODE, source: "fallback" };
  }
}
