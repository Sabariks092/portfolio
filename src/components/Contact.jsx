import { useRef, useState } from "react";
import { PxArrow } from "../lib/render.jsx";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Contact({ data }) {
  const cfg = data.config || {};
  const s = data.sections.contact;
  const formCopy = s.form || {};
  const profile = data.profile || {};
  const formRef = useRef(null);
  const [invalid, setInvalid] = useState({});
  const [status, setStatus] = useState({ cls: "", text: "" });
  const [busy, setBusy] = useState(false);

  const sentMsg = s.sent || "Thanks, your message is in. I'll get back to you soon.";
  const failedMsg = s.failed || "That didn't go through. Please try again, or email me directly.";

  function onSubmit(e) {
    e.preventDefault();
    const form = formRef.current;
    const fd = new FormData(form);
    const bad = {};
    ["name", "email", "message"].forEach((k) => {
      const v = String(fd.get(k) || "").trim();
      if (!v || (k === "email" && !EMAIL_RE.test(v))) bad[k] = true;
    });
    setInvalid(bad);
    if (Object.keys(bad).length) return setStatus({ cls: "err", text: "Please fill in your name, a valid email and a message." });

    const success = () => { setStatus({ cls: "ok", text: sentMsg }); form.reset(); };
    const fail = () => setStatus({ cls: "err", text: failedMsg });

    if (cfg.formEndpoint) {
      setBusy(true);
      fetch(cfg.formEndpoint, { method: "POST", body: fd, headers: { Accept: "application/json" } })
        .then((r) => (r.ok ? success() : fail()))
        .catch(fail)
        .finally(() => setBusy(false));
    } else if (cfg.email) {
      const body = "Name: " + fd.get("name") + "\nEmail: " + fd.get("email") + "\nPhone: " + (fd.get("phone") || "-") + "\nAbout: " + fd.get("type") + "\n\n" + fd.get("message");
      window.location.href = "mailto:" + cfg.email + "?subject=" + encodeURIComponent("[Portfolio] " + fd.get("type") + " — " + fd.get("name")) + "&body=" + encodeURIComponent(body);
      success();
    } else {
      fail();
    }
  }

  const field = (name) => "field" + (invalid[name] ? " invalid" : "");
  const phoneHref = cfg.whatsapp
    ? "https://wa.me/" + cfg.whatsapp
    : (cfg.phone ? "tel:" + cfg.phone.replace(/\s+/g, "") : "");

  return (
    <section className="contact" id="contact" data-theme="dark">
      <div className="wrap">
        <div className="sec-label" data-reveal=""><span>[05]</span> {s.label}</div>
        <h2 className="contact-title" data-reveal="">
          {s.title}
          {s.titleNeon && <><br /><span className="neon-text">{s.titleNeon}</span></>}
        </h2>
        <p className="sec-sub contact-sub" data-reveal="">{s.sub}</p>

        <div className="contact-grid">
          <form className="form" id="form" noValidate data-reveal="" ref={formRef} onSubmit={onSubmit}>
            <div className="field-row">
              <label className={field("name")}>
                <span className="field-label">{formCopy.nameLabel || "Your name"} <em>*</em></span>
                <input type="text" name="name" placeholder={formCopy.namePlaceholder || "What should I call you?"} required autoComplete="name" />
              </label>
              <label className={field("email")}>
                <span className="field-label">{formCopy.emailLabel || "Email"} <em>*</em></span>
                <input type="email" name="email" placeholder={formCopy.emailPlaceholder || "Where can I reply?"} required autoComplete="email" />
              </label>
            </div>
            <label className="field">
              <span className="field-label">{formCopy.phoneLabel || "Phone or WhatsApp"}</span>
              <input type="tel" name="phone" placeholder={formCopy.phonePlaceholder || "If you'd rather talk"} autoComplete="tel" />
            </label>

            <fieldset className="field chips">
              <legend className="field-label">{formCopy.topicLabel || "What's this about?"}</legend>
              {(s.topics || []).map((t, i) => (
                <label key={t}><input type="radio" name="type" value={t} defaultChecked={i === 0} /><span>{t}</span></label>
              ))}
            </fieldset>

            <label className={field("message")}>
              <span className="field-label">{formCopy.messageLabel || "Message"} <em>*</em></span>
              <textarea name="message" rows="5" placeholder={formCopy.messagePlaceholder || "Tell me a little about what you need"} required></textarea>
            </label>

            <div className="form-foot">
              <button className="btn btn-neon" type="submit" data-magnetic="" disabled={busy}>
                <span>{s.button || "Send message"}</span>
                <PxArrow />
              </button>
              <p className={"form-status" + (status.cls ? " " + status.cls : "")} id="formStatus" role="status" aria-live="polite">{status.text}</p>
            </div>
          </form>

          <aside className="direct" data-reveal="">
            <div className="direct-label">{s.directHeading || "Reach me directly"}</div>
            <ul className="direct-list">
              {profile.availability && profile.availability.text && (
                <li>
                  <span>Availability</span>
                  <div className="direct-avail">
                    {profile.availability.open && <i className="blink" aria-hidden="true"></i>}
                    {profile.availability.text}
                  </div>
                </li>
              )}
              {cfg.email && (
                <li><span>Email</span><a data-config="email" href={"mailto:" + cfg.email}>{cfg.email}</a></li>
              )}
              {(cfg.phone || cfg.whatsapp) && (
                <li>
                  <span>Phone / WhatsApp</span>
                  <a data-config="phone" href={phoneHref} target={cfg.whatsapp ? "_blank" : undefined} rel={cfg.whatsapp ? "noopener" : undefined}>
                    {cfg.phone || cfg.whatsapp}
                  </a>
                </li>
              )}
              {profile.resume && (
                <li><span>Resume</span><a href={profile.resume} target="_blank" rel="noopener">View / Download ↗</a></li>
              )}
              {(data.links || []).filter((l) => !l.footerOnly && l.href).map((l) => (
                <li key={l.label}><span>{l.label}</span><a href={l.href} target="_blank" rel="noopener">{l.text} ↗</a></li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
