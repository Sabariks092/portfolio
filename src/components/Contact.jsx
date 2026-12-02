import { useRef, useState } from "react";
import { PxArrow, BrandIcon, digits, fmtPhone } from "../lib/render.jsx";

/* small stroke icons for the rows that have no brand logo */
const LINE = {
  email: "M3 5h18v14H3zM3 6l9 7 9-7",
  phone: "M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2",
  resume: "M6 2h9l4 4v16H6zM14 2v5h5M9 12h7M9 16h7",
  avail: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 2"
};
const LineIcon = ({ name }) => <svg className="direct-ico-line" viewBox="0 0 24 24" aria-hidden="true"><path d={LINE[name]} /></svg>;
const Row = ({ icon, children }) => <li><i className="direct-ico">{icon}</i><div className="direct-row">{children}</div></li>;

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

    if (cfg.contactEndpoint) {
      // the portfolio API stores the enquiry and emails it (see VITE_CONTACT_URL / VITE_API_URL)
      setBusy(true);
      setStatus({ cls: "", text: "Sending…" });
      fetch(cfg.contactEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(Object.fromEntries(fd.entries()))
      })
        .then(async (r) => {
          if (r.ok) return success();
          const j = await r.json().catch(() => ({}));
          setStatus({ cls: "err", text: r.status === 429 && j.error ? j.error : failedMsg });
        })
        .catch(fail)
        .finally(() => setBusy(false));
    } else if (cfg.formEndpoint) {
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
    ? "https://wa.me/" + digits(cfg.whatsapp)
    : (cfg.phone ? "tel:+" + digits(cfg.phone) : "");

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

            {/* spam trap: people never see or fill this; the API ignores messages that have it */}
            <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true"
              style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />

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
                <Row icon={<LineIcon name="avail" />}>
                  <span>Availability</span>
                  <div className="direct-avail">
                    {profile.availability.open && <i className="blink" aria-hidden="true"></i>}
                    {profile.availability.text}
                  </div>
                </Row>
              )}
              {cfg.email && (
                <Row icon={<LineIcon name="email" />}><span>Email</span><a data-config="email" href={"mailto:" + cfg.email}>{cfg.email}</a></Row>
              )}
              {(cfg.phone || cfg.whatsapp) && (
                <Row icon={cfg.whatsapp ? <BrandIcon name="whatsapp" /> : <LineIcon name="phone" />}>
                  <span>Phone / WhatsApp</span>
                  <a data-config="phone" href={phoneHref} target={cfg.whatsapp ? "_blank" : undefined} rel={cfg.whatsapp ? "noopener" : undefined}>
                    {fmtPhone(cfg.phone || cfg.whatsapp)}
                  </a>
                </Row>
              )}
              {profile.resume && (
                <Row icon={<LineIcon name="resume" />}><span>Resume</span><a href={profile.resume} target="_blank" rel="noopener">View / Download ↗</a></Row>
              )}
              {(data.links || []).filter((l) => l.href).map((l) => (
                <Row key={l.label} icon={l.icon ? <BrandIcon name={l.icon} /> : <b>{String(l.label || "").slice(0, 2).toUpperCase()}</b>}>
                  <span>{l.label}</span><a href={l.href} target="_blank" rel="noopener">{l.text} ↗</a>
                </Row>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
