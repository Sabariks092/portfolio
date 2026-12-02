import { pad, Sprite } from "../lib/render.jsx";
import CoLogo from "./CoLogo.jsx";

/* Education (the UG degree only) and recognition, all in one row of matching cards */
export default function Education({ data }) {
  const s = data.sections.education;
  const ach = data.achievements || [];
  const ug = (data.education || [])[0];
  const achLabel = s.recognitionLabel || "Achievements";

  return (
    <section className="edu" id="education" data-theme="light">
      <div className="wrap">
        <div className="sec-head">
          <div className="sec-label" data-reveal=""><span>[04]</span> {s.label}</div>
          <h2 className="sec-title" data-reveal=""><span data-scramble="">{s.title}</span></h2>
          {s.sub && <p className="sec-sub" data-reveal="">{s.sub}</p>}
        </div>

        <div className="edu-row" style={{ "--ach-n": Math.max(1, ach.length) }}>
          {ug && (
            <div className="edu-col edu-col-ug">
              <div className="ach-head" data-reveal="">
                <span className="ach-label">{s.label || "Education"}</span>
              </div>
              <article className="ach" data-reveal="">
                <div className="ach-sprite" data-sprite={ug.sprite}><Sprite name={ug.sprite || "cap"} /></div>
                <div className="ach-body">
                  <div className="ach-meta"><span className="ach-year">{ug.years}</span></div>
                  <h4>{ug.degree}</h4>
                  <div className="ach-school">
                    <CoLogo src={ug.logo} alt={ug.school ? ug.school + " logo" : ""} className="co-logo-inline" size={64} />
                    {ug.school}
                  </div>
                  {ug.desc && <p>{ug.desc}</p>}
                  {ug.score && (
                    <div className="ach-score"><span>{ug.scoreLabel}</span><b>{ug.score}</b></div>
                  )}
                </div>
              </article>
            </div>
          )}

          {ach.length > 0 && (
            <div className="edu-col edu-col-ach">
              <div className="ach-head" data-reveal="">
                <span className="ach-label">{achLabel}</span>
                <span className="ach-count">{pad(ach.length)} unlocked</span>
              </div>
              <div className="ach-cards">
                {ach.map((a, i) => (
                  <article key={i} className="ach" data-reveal="">
                    <div className="ach-sprite" data-sprite={a.sprite}><Sprite name={a.sprite} /></div>
                    <div className="ach-body">
                      <div className="ach-meta"><span className="ach-year">{a.year}</span><span>{a.org}</span></div>
                      <h4>{a.title}</h4>
                      <p>{a.desc}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
