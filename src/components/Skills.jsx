import { pad, Sprite, ToolIcon } from "../lib/render.jsx";

export default function Skills({ data }) {
  const { skills, keyboard, sections } = data;
  const s = sections.skills;
  return (
    <section className="skills" id="skills" data-theme="dark">
      <div className="wrap skills-grid">
        <div className="skills-left">
          <div className="sec-head">
            <div className="sec-label" data-reveal=""><span>[02]</span> {s.label}</div>
            <h2 className="sec-title" data-reveal=""><span data-scramble="">{s.title}</span></h2>
            <p className="sec-sub" data-reveal="">{s.sub}</p>
          </div>

          <div className="skill-list" id="inventory">
            {skills.map((area, i) => (
              <div key={i} className="skill-row" data-reveal="" data-area={i}>
                <span className="skill-idx">{pad(i + 1)}</span>
                <div className="skill-main">
                  <h3 className="skill-name">{area.area}<span className="slot-count">×{area.tools.length}</span></h3>
                  <div className="tools">
                    {area.tools.map((t) => <span key={t} className="tool" data-tool={t}><ToolIcon tool={t} keyboard={keyboard} />{t}</span>)}
                  </div>
                </div>
                <div className="skill-sprite"><Sprite name={area.sprite} /></div>
              </div>
            ))}
          </div>
        </div>

        <div className="skills-right">
          {/* the 3D keyboard docks into this box while the skills section is on screen */}
          <div className="kb-dock" id="kbDock" aria-hidden="true">
            <span className="kb-dock-tag tl">{keyboard.length} keys · {skills.length} areas</span>
            <span className="kb-dock-tag br">{s.dockHint}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
