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
  return (
    <section className="edu" id="education" data-theme="light">
      <div className="wrap">
        <div className="sec-head">
          <div className="sec-label" data-reveal=""><span>[04]</span> {s.label}</div>
          <h2 className="sec-title" data-reveal=""><span data-scramble="">{s.title}</span></h2>
        </div>

        <div className="edu-grid">
          {data.education.map((d, i) => (
            <article key={i} className="degree" data-reveal="">
              <div className="degree-top">
                <div className="degree-sprite" data-sprite={d.sprite}><Sprite name={d.sprite} /></div>
                <span className="degree-years">{d.years}</span>
              </div>
              <h3>{d.degree}</h3>
              <div className="degree-school">{d.school}</div>
              <p>{d.desc}</p>
              {d.score && (
                <div className="degree-score">
                  <span className="score-label">{d.scoreLabel}</span>
                  <span className="score-num">{d.score}</span>
                  <Blocks pct={d.scorePercent} />
                </div>
              )}
            </article>
          ))}

          <div className="achievements">
            <div className="ach-head" data-reveal="">
              <span className="ach-label">Achievements</span>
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
