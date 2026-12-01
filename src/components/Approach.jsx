import { Fragment } from "react";
import { Rich } from "../lib/render.jsx";

function StatValue({ parts }) {
  return parts.map((p, i) =>
    typeof p === "string" ? p
      : p.count !== undefined ? <span key={i} data-count={p.count}>0</span>
      : <small key={i}>{p.small}</small>
  );
}

export default function Approach({ data }) {
  const a = data.approach;
  const words = a.lead.trim().split(/\s+/);
  return (
    <section className="approach" id="about" data-theme="light">
      <div className="wrap">
        <div className="sec-label" data-reveal=""><span>[00]</span> {a.label}</div>
        {/* each word fades in as you scroll (engine) */}
        <p className="approach-lead" data-words="">
          {words.map((w, i) => <Fragment key={i}>{i > 0 && " "}<span className="w">{w}</span></Fragment>)}
        </p>
        <div className="approach-cols">
          {a.columns.map((c, i) => <p key={i} data-reveal=""><Rich text={c} /></p>)}
        </div>

        <div className="stats">
          {a.stats.map((s, i) => (
            <div key={i} className={"stat" + (s.neon ? " stat-neon" : "")} data-reveal="">
              <div className="stat-num"><StatValue parts={s.value} /></div>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
