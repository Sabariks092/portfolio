import { useState } from "react";
import { pad, Sprite } from "../lib/render.jsx";
import CoLogo from "./CoLogo.jsx";

function FeaturedCard({ p, i }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(p.image && !imgFailed);

  return (
    <article className="pcard" data-tone={p.tone}>
      <div className={"pcard-art" + (showImage ? " has-img" : "")}>
        {showImage ? (
          <img
            className="pcard-cover"
            src={p.image}
            alt={p.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="pcard-sprite"><Sprite name={p.sprite} /></div>
        )}
        {/* <span className="pcard-idx">{pad(i + 1)}</span> */}
        {p.companyLogo && (
          <span className="pcard-co" title={p.company || ""}>
            <CoLogo src={p.companyLogo} alt={p.company ? p.company + " logo" : ""} className="" />
          </span>
        )}
        <span className="pcard-kind">{p.kind}</span>
        {/* {p.status && <span className="pcard-status">{p.status}</span>} */}
      </div>
      <div className="pcard-body">
        <h3 className="pcard-title">{p.title}</h3>
        {p.tagline && <div className="pcard-tag">{p.tagline}</div>}
        <p className="pcard-desc">{p.desc}</p>
        {p.highlights && p.highlights.length > 0 && (
          <ul className="pcard-highlights">
            {p.highlights.map((h, k) => <li key={k}>{h}</li>)}
          </ul>
        )}
        {p.stack && p.stack.length > 0 && (
          <div className="stack-chips">{p.stack.map((s, k) => <span key={k}>{s}</span>)}</div>
        )}
        <div className="pcard-links">
          {p.links && p.links.length
            ? p.links.map((l, k) => <a key={k} className={"plink" + (l.primary ? " primary" : "")} href={l.href} target="_blank" rel="noopener">{l.label} ↗</a>)
            : <span className="plink-none">Client project · links not public</span>}
        </div>
      </div>
    </article>
  );
}

function CategoryCard({ c, ci, total }) {
  const n = c.items.length;
  return (
    <article className="scard" style={{ "--i": ci }}>
      <div className="scard-inner">
        <div className="scard-side">
          <div className="scard-label">Category {pad(ci + 1)} / {pad(total)}</div>
          <div className="scard-sprite"><Sprite name={c.sprite} /></div>
          <h3 className="scard-title">{c.title}</h3>
          {c.note && <p className="scard-note">{c.note}</p>}
          <span className="scard-count">{pad(n)}{n === 1 ? " project" : " projects"}</span>
        </div>
        <div className={"scard-items" + (n < 3 ? " few" : "")}>
          {c.items.map((r, k) => (
            <div key={k} className="sitem">
              <div className="sitem-top">
                <span className="sitem-name">
                  <CoLogo src={r.companyLogo} alt={r.company ? r.company + " logo" : ""} className="co-logo-inline" size={64} />
                  {r.name}
                </span>
                <span className="sitem-links">{(r.links || []).map((l, j) => <a key={j} href={l.href} target="_blank" rel="noopener">{l.label} ↗</a>)}</span>
              </div>
              {r.what && <p className="sitem-what">{r.what}</p>}
              {r.stack && <span className="sitem-stack">{r.stack}</span>}
            </div>
          ))}
        </div>
        <span className="scard-num" aria-hidden="true">{pad(ci + 1)}</span>
      </div>
    </article>
  );
}

export default function Work({ data }) {
  const { featured, sections } = data;
  const cats = (data.workbench || []).filter((c) => c.items && c.items.length);
  const w = sections.work, b = sections.bench;
  return (
    <section className="work" id="work" data-theme="light">
      <div className="hwork" id="hwork">
        <div className="hwork-track" id="hworkTrack">
          <div className="hwork-intro">
            <div className="sec-label"><span>[01]</span> {w.label}</div>
            <h2 className="sec-title big"><span data-scramble="">{w.title}</span></h2>
            <p className="sec-sub">{w.sub}</p>
            <div className="hwork-hint"><span className="arrow-px"></span> {w.hint}</div>
            <div className="hwork-counter"><span id="workIdx">01</span> / <span id="workTotal">{pad(featured.length)}</span></div>
          </div>
          {featured.map((p, i) => <FeaturedCard key={p.slug || p.title || i} p={p} i={i} />)}
        </div>
        <div className="hwork-bar"><i id="workBar"></i></div>
      </div>

      {cats.length > 0 && (
        <div className="wrap bench">
          <div className="bench-head">
            <div className="sec-label" data-reveal=""><span>[01.b]</span> {b.label}</div>
            <h3 className="bench-heading" data-reveal="">{b.heading}</h3>
            {b.sub && <p className="sec-sub" data-reveal="">{b.sub}</p>}
          </div>

          {/* one sticky card per category; each new card slides up over the previous one */}
          <div className="stack" id="stack">
            {cats.map((c, ci) => <CategoryCard key={c.title || ci} c={c} ci={ci} total={cats.length} />)}
          </div>
        </div>
      )}
    </section>
  );
}
