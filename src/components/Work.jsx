import { pad, Sprite } from "../lib/render.jsx";

function FeaturedCard({ p, i }) {
  return (
    <article className="pcard" data-tone={p.tone}>
      <div className="pcard-art">
        <span className="pcard-idx">{pad(i + 1)}</span>
        <span className="pcard-kind">{p.kind}</span>
        <div className="pcard-sprite"><Sprite name={p.sprite} /></div>
        <span className="pcard-status">{p.status}</span>
      </div>
      <div className="pcard-body">
        <h3 className="pcard-title">{p.title}</h3>
        <div className="pcard-tag">{p.tagline}</div>
        <p className="pcard-desc">{p.desc}</p>
        <div className="stack-chips">{p.stack.map((s, k) => <span key={k}>{s}</span>)}</div>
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
          <p className="scard-note">{c.note}</p>
          <span className="scard-count">{pad(n)}{n === 1 ? " project" : " projects"}</span>
        </div>
        <div className={"scard-items" + (n < 3 ? " few" : "")}>
          {c.items.map((r, k) => (
            <div key={k} className="sitem">
              <div className="sitem-top">
                <span className="sitem-name">{r.name}</span>
                <span className="sitem-links">{(r.links || []).map((l, j) => <a key={j} href={l.href} target="_blank" rel="noopener">{l.label} ↗</a>)}</span>
              </div>
              <p className="sitem-what">{r.what}</p>
              <span className="sitem-stack">{r.stack}</span>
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
          {featured.map((p, i) => <FeaturedCard key={i} p={p} i={i} />)}
        </div>
        <div className="hwork-bar"><i id="workBar"></i></div>
      </div>

      <div className="wrap bench">
        <div className="bench-head">
          <div className="sec-label" data-reveal=""><span>[01.b]</span> {b.label}</div>
          <h3 className="bench-heading" data-reveal="">{b.heading}</h3>
        </div>

        {/* one sticky card per category; each new card slides up over the previous one */}
        <div className="stack" id="stack">
          {cats.map((c, ci) => <CategoryCard key={ci} c={c} ci={ci} total={cats.length} />)}
        </div>
      </div>
    </section>
  );
}
