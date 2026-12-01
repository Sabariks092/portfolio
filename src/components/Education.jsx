import { pad, Sprite } from "../lib/render.jsx";

/* 20 pixel blocks, one per 5% */
function Blocks({ pct }) {
  const filled = (parseFloat(pct) || 0) / 5;
  return (
    <span className="blocks" data-blocks={pct}>
      {Array.from({ length: 20 }, (_, i) => <i key={i} className={i + 1 <= filled ? "on" : i < filled ? "half" : ""}></i>)}
    </span>
  );
}

export default function Education({ data }) {
  const s = data.sections.education;
  const ach = data.achievements || [];
  const rest = data.educationRest || [];
  const achLabel = s.recognitionLabel || "Achievements";

  return (
    <section className="edu" id="education" data-theme="light">
      <div className="wrap">
        <div className="sec-head">
          <div className="sec-label" data-reveal=""><span>[04]</span> {s.label}</div>
          <h2 className="sec-title" data-reveal=""><span data-scramble="">{s.title}</span></h2>
          {s.sub && <p className="sec-sub" data-reveal="">{s.sub}</p>}
        </div>

        <div className="edu-grid">
          <div className="edu-main">
            {data.education.map((d, i) => (
              <article key={i} className="degree" data-reveal="">
                <div className="degree-top">
                  <div className="degree-sprite" data-sprite={d.sprite}><Sprite name={d.sprite} /></div>
                  <span className="degree-years">{d.years}</span>
                </div>
                <h3>{d.degree}</h3>
                <div className="degree-school">{d.school}</div>
                {d.desc && <p>{d.desc}</p>}
                {d.score && (
                  <div className="degree-score">
                    <span className="score-label">{d.scoreLabel}</span>
                    <span className="score-num">{d.score}</span>
                    <Blocks pct={d.scorePercent} />
                  </div>
                )}
              </article>
            ))}

            {rest.length > 0 && (
              <div className="edu-rest">
                {rest.map((r, i) => (
                  <article key={i} className="degree-mini" data-reveal="">
                    <div className="degree-mini-top">
                      <h4>{r.degree}</h4>
                      <span className="degree-years">{r.years}</span>
                    </div>
                    <div className="degree-school">{r.school}</div>
                    {r.desc && <p>{r.desc}</p>}
                    {r.score && (
                      <div className="degree-mini-score">
                        <span className="score-label">{r.scoreLabel}</span>
                        <span className="degree-mini-num">{r.score}</span>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="achievements">
            <div className="ach-head" data-reveal="">
              <span className="ach-label">{achLabel}</span>
              <span className="ach-count">{pad(ach.length)} unlocked</span>
            </div>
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
      </div>
    </section>
  );
}
