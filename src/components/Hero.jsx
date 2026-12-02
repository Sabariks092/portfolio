import { Fragment } from "react";
import { Rich, PxArrow } from "../lib/render.jsx";

export default function Hero({ data }) {
  const { profile, hero } = data;
  const ctas = Array.isArray(hero.ctas) && hero.ctas.length
    ? hero.ctas
    : [
      { label: hero.primaryCta, href: "#work", solid: true },
      { label: hero.secondaryCta, href: "#contact", solid: false }
    ];

  return (
    <section className="hero" data-theme="light" id="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="hero-hi" data-hero-in=""><span className="tag-ink">{hero.hi}</span><span className="caret"></span></p>

          <h1 className="hero-name" aria-label={profile.name}>
            <span className="name-big" id="nameBig" aria-hidden="true">
              {[...profile.firstName].map((ch, i) => <span key={i}>{ch}</span>)}
            </span>
            <span className="name-tape" data-hero-in="" aria-hidden="true">
              <span data-scramble="">{profile.restName}</span>
            </span>
          </h1>

          <p className="hero-statement" data-hero-in=""><Rich text={hero.statement} /></p>

          <div className="hero-cta" data-hero-in="">
            {ctas.map((cta, i) => {
              const isHash = String(cta.href || "").startsWith("#");
              return (
                <a
                  key={cta.label + i}
                  href={cta.href}
                  className={"btn " + (cta.solid ? "btn-ink" : "btn-line")}
                  data-link={isHash ? "" : undefined}
                  target={isHash ? undefined : "_blank"}
                  rel={isHash ? undefined : "noopener"}
                  data-magnetic=""
                >
                  <span>{cta.label}</span>
                  {cta.solid && <PxArrow />}
                </a>
              );
            })}
            {profile.resume && (
              <a href={profile.resume} className="btn btn-line" target="_blank" rel="noopener" data-magnetic="">
                <span>Resume ↗</span>
              </a>
            )}
          </div>

          <p className="hero-meta" data-hero-in="">
            <span className="pin" aria-hidden="true"></span>
            <span>{hero.meta}</span>
          </p>

          {profile.availability && profile.availability.open && profile.availability.text && (
            <p className="hero-avail" data-hero-in="">
              <i className="blink" aria-hidden="true"></i>
              <span>{profile.availability.text}</span>
            </p>
          )}
        </div>

        <div className="hero-visual">
          <div className="portrait" id="portraitFrame">
            <div className="win-bar">
              <span className="win-dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span className="win-title">{profile.portraitFile}</span>
              <span className="win-px" id="pxReadout">PX 64</span>
            </div>
            <div className="portrait-stage">
              <canvas id="portraitCanvas" aria-label={"Portrait of " + profile.shortName} role="img"></canvas>
              <div className="portrait-hint" id="portraitHint">
                <span>{hero.photoHint}</span>
                <code>{profile.portrait}</code>
              </div>
              {/* curved caps text inside the photo, around its top-left corner */}
              <div className="corner-arc" aria-hidden="true">
                <svg viewBox="0 0 150 150">
                  <defs><path id="arcPath" d="M 6 112 A 106 106 0 0 0 112 6" /></defs>
                  <path className="arc-guide" d="M 6 130 A 124 124 0 0 0 130 6" />
                  <text><textPath href="#arcPath" startOffset="50%" textAnchor="middle">{hero.arcText}</textPath></text>
                </svg>
              </div>
              <span className="corner tl"></span><span className="corner tr"></span><span className="corner bl"></span><span className="corner br"></span>
            </div>
            <div className="win-foot">
              <span>{profile.coords}</span>
              <span>{profile.timezoneLabel} <span data-clock="">--:--</span></span>
            </div>

            <div className="sticker sticker-tag">
              {hero.sticker.map((w, i) => <Fragment key={i}>{i > 0 && <br />}{w}</Fragment>)}
            </div>
            {/* <div className="sticker sticker-hover">{hero.hoverSticker}</div> */}
          </div>
        </div>
      </div>

      {/* small screens: the 3D skills keyboard rests here instead of over the photo */}
      <div className="wrap hero-kb" id="kbHeroSlot" aria-hidden="true"></div>

      <div className="wrap hero-foot">
        <span className="scroll-cue"></span>
        <span className="hero-index">Portfolio · {data.meta.year} · {data.meta.version}</span>
      </div>
    </section>
  );
}
