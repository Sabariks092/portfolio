import { Fragment } from "react";
import { SPRITES } from "../data/sprites.js";
import { SKILL_ICONS, SKILL_LINE_ICONS } from "../data/icons.js";

export const pad = (n) => (n < 10 ? "0" : "") + n;

/* ---------- inline markup: ==mark==  [[pixel underline]]  **strong** ---------- */
const TOKEN = /(==(.+?)==|\[\[(.+?)\]\]|\*\*(.+?)\*\*)/g;
export function Rich({ text }) {
  if (!text) return null;
  const out = [];
  let last = 0, m, i = 0;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(text))) {
    if (m.index > last) out.push(<Fragment key={i++}>{text.slice(last, m.index)}</Fragment>);
    if (m[2] !== undefined) out.push(<mark key={i++}>{m[2]}</mark>);
    else if (m[3] !== undefined) out.push(<span key={i++} className="u-px">{m[3]}</span>);
    else out.push(<strong key={i++}>{m[4]}</strong>);
    last = TOKEN.lastIndex;
  }
  if (last < text.length) out.push(<Fragment key={i++}>{text.slice(last)}</Fragment>);
  return out;
}
/* the same markup, flattened to plain text (for the chatbot and aria labels) */
export const plain = (text) => String(text || "").replace(TOKEN, (_, __, a, b, c) => a ?? b ?? c);

/* ---------- 12x12 pixel sprite ---------- */
export function Sprite({ name }) {
  const rows = SPRITES[name];
  if (!rows) return null;
  const rects = [];
  for (let y = 0; y < 12; y++) {
    const row = (rows[y] || "").slice(0, 12);
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === "." || ch === " ") continue;
      rects.push(<rect key={x + ":" + y} className={"sp-" + ch} x={x} y={y} width="1.02" height="1.02" />);
    }
  }
  return <svg className="sprite-svg" viewBox="0 0 12 12" aria-hidden="true">{rects}</svg>;
}

/* ---------- outline icon for a skill chip: brand logo, or a line icon for generic skills ---------- */
export function ToolIcon({ tool, keyboard }) {
  const key = (keyboard || []).find((k) => k.tool === tool && k.icon);
  if (key && SKILL_ICONS[key.icon])
    return <svg className="ti ti-brand" viewBox="0 0 24 24" aria-hidden="true"><path d={SKILL_ICONS[key.icon]} /></svg>;
  if (SKILL_LINE_ICONS[tool])
    return <svg className="ti ti-line" viewBox="0 0 24 24" aria-hidden="true"><path d={SKILL_LINE_ICONS[tool]} /></svg>;
  return null;
}

export function BrandIcon({ name }) {
  const d = SKILL_ICONS[name];
  return d ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg> : null;
}

/* the pixel arrow used on buttons */
export const PxArrow = () => (
  <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M4 1h2v1H4zM4 8h2v1H4zM6 2h1v1H6zM6 7h1v1H6zM7 3h1v1H7zM7 6h1v1H7zM8 4h1v2H8zM1 4h7v2H1z" /></svg>
);

/* phone helpers: "+918778377449" → "+91 87783 77449" for display; digits only for wa.me links */
export const digits = (p) => String(p || "").replace(/\D/g, "");
export function fmtPhone(p) {
  const raw = String(p || "").trim();
  const d = digits(raw);
  if (d.length === 12 && d.startsWith("91")) return "+91 " + d.slice(2, 7) + " " + d.slice(7);
  if (d.length === 10) return d.slice(0, 5) + " " + d.slice(5);
  return raw;
}
