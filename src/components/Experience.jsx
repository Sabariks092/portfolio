import CoLogo from "./CoLogo.jsx";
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

          {data.experience.map((job, i) => {
            const modeText = [job.employmentType, job.workMode].filter(Boolean).join(" · ");
            return (
              <article key={i} className="job" data-reveal="">
                <span className="job-node" aria-hidden="true"></span>
                <div className="job-meta">
                  <span className="save">{job.save || "SAVE_" + String(data.experience.length - i).padStart(2, "0")}</span>
                  <span>{job.period}</span>
                  {modeText && <span className="job-badge">{modeText}</span>}
                  {job.current && <span className="live"><i className="blink"></i>Now</span>}
                </div>
                <h3 className="job-role">{job.role}</h3>
                <div className="job-co">
                  <CoLogo src={job.logo} alt={job.companyName ? job.companyName + " logo" : ""} className="co-logo-job" size={160} />
                  {job.companyUrl
                    ? <a href={job.companyUrl} target="_blank" rel="noopener">{job.company} ↗</a>
                    : job.company}
                  {job.place && <span> · {job.place}</span>}
                </div>
                {job.summary && <p className="job-sum">{job.summary}</p>}
                {job.points && job.points.length > 0 && (
                  <ul className="job-points">
                    {job.points.map((pt, k) => <li key={k}>{pt}</li>)}
                  </ul>
                )}
                {job.skills && job.skills.length > 0 && (
                  <div className="job-skills">
                    {job.skills.map((sk, k) => <span key={k}>{sk}</span>)}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
