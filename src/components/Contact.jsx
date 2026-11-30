import { useRef, useState } from "react";
import { PxArrow } from "../lib/render.jsx";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function DirectLink({ kind, cfg }) {
  if (kind === "email" && cfg.email) return <a data-config="email" href={"mailto:" + cfg.email}>{cfg.email}</a>;
  if (kind === "phone" && cfg.phone) {
    return cfg.whatsapp
      ? <a data-config="phone" href={"https://wa.me/" + cfg.whatsapp} target="_blank" rel="noopener">{cfg.phone}</a>
      : <a data-config="phone" href={"tel:" + cfg.phone.replace(/\s+/g, "")}>{cfg.phone}</a>;
  }
  return <a data-config={kind} style={{ opacity: ".55" }}>{kind === "email" ? "[your email]" : "[your number]"}</a>;
}

export default function Contact({ data }) {
  const cfg = data.config || {};
  const s = data.sections.contact;
  const formRef = useRef(null);
  const [invalid, setInvalid] = useState({});
  const [status, setStatus] = useState({ cls: "", text: "" });
  const [busy, setBusy] = useState(false);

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

    const success = () => { setStatus({ cls: "ok", text: "Thanks, your message is in. I'll get back to you soon." }); form.reset(); };
    const fail = () => setStatus({ cls: "err", text: "That didn't go through. Please try again, or email me directly." });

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

  return (
    <section className="contact" id="contact" data-theme="dark">
      <div className="wrap">
        <div className="sec-label" data-reveal=""><span>[05]</span> {s.label}</div>
        <h2 className="contact-title" data-reveal="">
          {s.title}<br /><span className="neon-text">{s.titleNeon}</span>
        </h2>
        <p className="sec-sub contact-sub" data-reveal="">{s.sub}</p>

        <div className="contact-grid">
          <form className="form" id="form" noValidate data-reveal="" ref={formRef} onSubmit={onSubmit}>
            <div className="field-row">
              <label className={field("name")}>
                <span className="field-label">Your name <em>*</em></span>
                <input type="text" name="name" placeholder="What should I call you?" required autoComplete="name" />
              </label>
              <label className={field("email")}>
                <span className="field-label">Email <em>*</em></span>
                <input type="email" name="email" placeholder="Where can I reply?" required autoComplete="email" />
              </label>
            </div>
            <label className="field">
              <span className="field-label">Phone or WhatsApp</span>
              <input type="tel" name="phone" placeholder="If you'd rather talk" autoComplete="tel" />
            </label>

            <fieldset className="field chips">
              <legend className="field-label">What's this about?</legend>
              {s.topics.map((t, i) => (
                <label key={t}><input type="radio" name="type" value={t} defaultChecked={i === 0} /><span>{t}</span></label>
              ))}
            </fieldset>

            <label className={field("message")}>
              <span className="field-label">Message <em>*</em></span>
              <textarea name="message" rows="5" placeholder="Tell me a little about what you need" required></textarea>
            </label>

            <div className="form-foot">
              <button className="btn btn-neon" type="submit" data-magnetic="" disabled={busy}><span>Send message</span>
                <PxArrow />
              </button>
              <p className={"form-status" + (status.cls ? " " + status.cls : "")} id="formStatus" role="status" aria-live="polite">{status.text}</p>
            </div>
          </form>

          <aside className="direct" data-reveal="">
            <div className="direct-label">Reach me directly</div>
            <ul className="direct-list">
              <li><span>Email</span><DirectLink kind="email" cfg={cfg} /></li>
              <li><span>Phone / WhatsApp</span><DirectLink kind="phone" cfg={cfg} /></li>
              {data.links.filter((l) => !l.footerOnly && l.href).map((l) => (
                <li key={l.label}><span>{l.label}</span><a href={l.href} target="_blank" rel="noopener">{l.text} ↗</a></li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
