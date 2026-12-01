import { useEffect, useRef, useState } from "react";
import { BrandIcon } from "../lib/render.jsx";

function CopyButton({ l }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const done = () => { setCopied(true); clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(false), 1600); };
  const onClick = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(l.copy).then(done, done);
    else done();
  };
  return (
    <button className={"social" + (copied ? " is-copied" : "")} type="button" data-copy={l.copy} aria-label={`${l.label}: ${l.copy} (copy username)`} data-icon={l.icon} onClick={onClick}>
      {l.icon ? <BrandIcon name={l.icon} /> : <b className="social-txt">{String(l.label || "").slice(0, 2).toUpperCase()}</b>}
      <span>{copied ? "Copied " + l.copy : `${l.label} · ${l.copy}`}</span>
    </button>
  );
}

export default function Footer({ data }) {
  const f = data.footer;
  const words = f.words || [];
  const socialLinks = (data.links || []).filter((l) => l.href || l.copy);
  return (
    <footer className="foot" data-theme="dark">
      <div className="wrap foot-grid">
        <div className="foot-words" aria-label={f.wordsLabel || words.join(" ")}>
          {words.map((w, i) => <span key={i} className={i === words.length - 1 ? "neon-text" : undefined}>{w}</span>)}
        </div>
        <div className="foot-slot" id="footAnchor" aria-hidden="true"><span>{f.slot}</span></div>
      </div>
      {socialLinks.length > 0 && (
        <div className="wrap foot-social">
          <span className="foot-social-label">{f.socialLabel}</span>
          <div className="socials">
            {socialLinks.map((l) =>
              l.copy
                ? <CopyButton key={l.label} l={l} />
                : (
                  <a key={l.label} className="social" href={l.href} target="_blank" rel="noopener" aria-label={l.label} data-icon={l.icon || undefined}>
                    {l.icon ? <BrandIcon name={l.icon} /> : <b className="social-txt">{String(l.label || "").slice(0, 2).toUpperCase()}</b>}
                    <span>{l.label}</span>
                  </a>
                )
            )}
          </div>
        </div>
      )}
      <div className="wrap foot-bar">
        <span>{f.credit}</span>
        <span className="foot-clock">{data.profile.city} · <span data-clock="">--:--:--</span> {data.profile.timezoneLabel}</span>
        <a href="#top" data-link="" className="to-top">Back to top ↑</a>
      </div>
    </footer>
  );
}
