import { pad } from "../lib/render.jsx";

export default function Nav({ data }) {
  const { meta, profile } = data;
  const links = data.nav && data.nav.length
    ? data.nav
    : [
      { id: "work", href: "#work", label: "Work" },
      { id: "skills", href: "#skills", label: "Skills" },
      { id: "experience", href: "#experience", label: "Experience" },
      { id: "education", href: "#education", label: "Education" },
      { id: "contact", href: "#contact", label: "Contact" }
    ];

  return (
    <>
      <header className="nav" id="nav">
        <a href="#top" className="logo" data-link="">
          <span className="logo-text">{meta.logo}</span>
        </a>
        <nav className="nav-links" aria-label="Primary">
          {links.map((item, i) => (
            <a key={item.href} href={item.href} data-link=""><span>{pad(i + 1)}</span>{item.label}</a>
          ))}
        </nav>
        <div className="nav-meta">
          <button className="snd" id="sndToggle" type="button" aria-pressed="true" title="Keyboard click sound"><i aria-hidden="true"></i><span>SND ON</span></button>
          <span className="clock"><i className="blink"></i><span>{profile.cityCode}</span> <span data-clock="">--:--:--</span></span>
          <span className="progress" id="progress" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => <i key={i}></i>)}
          </span>
        </div>
        <button className="nav-burger" id="burger" aria-label="Open menu" aria-expanded="false"><i></i><i></i></button>
      </header>

      <div className="mnav" id="mnav">
        {links.map((item) => <a key={item.href} href={item.href} data-link="">{item.label}</a>)}
      </div>
    </>
  );
}
