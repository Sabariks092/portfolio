const LINKS = [["work", "Work"], ["skills", "Skills"], ["experience", "Experience"], ["education", "Education"], ["contact", "Contact"]];

export default function Nav({ data }) {
  const { meta, profile } = data;
  return (
    <>
      <header className="nav" id="nav">
        <a href="#top" className="logo" data-link="">
          <span className="logo-text">{meta.logo}</span>
        </a>
        <nav className="nav-links" aria-label="Primary">
          {LINKS.map(([id, label], i) => (
            <a key={id} href={"#" + id} data-link=""><span>{"0" + (i + 1)}</span>{label}</a>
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
        {LINKS.map(([id, label]) => <a key={id} href={"#" + id} data-link="">{label}</a>)}
      </div>
    </>
  );
}
