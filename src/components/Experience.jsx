export default function Experience({ data }) {
  const s = data.sections.experience;
  return (
    <section className="exp" id="experience" data-theme="dark">
      <div className="wrap exp-grid">
        <div className="exp-side">
          <div className="sec-label" data-reveal=""><span>[03]</span> {s.label}</div>
          <h2 className="sec-title" data-reveal=""><span data-scramble="">{s.title}</span></h2>
          <p className="sec-sub" data-reveal="">{s.sub}</p>
        </div>

        <div className="exp-list">
          <div className="exp-line" aria-hidden="true"><i id="expFill"></i></div>

          {data.experience.map((job, i) => (
            <article key={i} className="job" data-reveal="">
              <span className="job-node" aria-hidden="true"></span>
              <div className="job-meta">
                <span className="save">{job.save || "SAVE_" + String(data.experience.length - i).padStart(2, "0")}</span>
                <span>{job.period}</span>
                {job.current && <span className="live"><i className="blink"></i>Now</span>}
              </div>
              <h3 className="job-role">{job.role}</h3>
              <div className="job-co">{job.company} <span>· {job.place}</span></div>
              <p className="job-sum">{job.summary}</p>
              <ul className="job-points">
                {job.points.map((pt, k) => <li key={k}>{pt}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
