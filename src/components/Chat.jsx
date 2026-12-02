import { useEffect, useMemo, useRef, useState } from "react";
import { createChatBrain, fmt } from "../engine/chatBrain.js";
import { BrandIcon } from "../lib/render.jsx";

/* friendly smooth robot face for the AI chat */
function BotIcon() {
  return (
    <svg className="bot-icon" viewBox="0 0 48 48" aria-hidden="true">
      <line x1="24" y1="6" x2="24" y2="12" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="24" cy="5" r="3" fill="#7CF5C8" />
      <rect x="4" y="21" width="5" height="11" rx="2.5" fill="#fff" opacity=".85" />
      <rect x="39" y="21" width="5" height="11" rx="2.5" fill="#fff" opacity=".85" />
      <rect x="8" y="12" width="32" height="28" rx="11" fill="#fff" />
      <rect x="12.5" y="17" width="23" height="17" rx="7.5" fill="#1E1B4B" />
      <ellipse cx="19" cy="24.5" rx="2.6" ry="3.2" fill="#7CF5C8" />
      <ellipse cx="29" cy="24.5" rx="2.6" ry="3.2" fill="#7CF5C8" />
      <path d="M20 29.6q4 2.6 8 0" fill="none" stroke="#7CF5C8" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/* "Lakshmi" AI chat in the bottom-right corner */
export default function Chat({ data }) {
  const C = data.chat || {};
  const cfg = data.config || {};
  const waNumber = String(cfg.whatsapp || cfg.phone || "").replace(/\D/g, "");
  const brain = useMemo(() => createChatBrain(data), [data]);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]);              // { role, html, typing? }
  const [showSugg, setShowSugg] = useState(false);
  const [busy, setBusy] = useState(false);
  const history = useRef([]);
  const greeted = useRef(false);
  const rootRef = useRef(null), logRef = useRef(null), inputRef = useRef(null), launchRef = useRef(null);

  function toggle(state) {
    const next = state === undefined ? !open : state;
    setOpen(next);
    if (next && !greeted.current) {
      greeted.current = true;
      setMsgs((m) => [...m, { role: "model", html: fmt(C.greeting || "Hi!") }]);
      setShowSugg(true);
    }
    if (next) setTimeout(() => inputRef.current && inputRef.current.focus(), 50);
  }

  function send(q) {
    q = (q || "").trim();
    if (!q || busy) return;
    setBusy(true);
    history.current.push({ role: "user", text: q });
    setMsgs((m) => [...m, { role: "user", html: fmt(q) }, { role: "model", typing: true }]);
    if (inputRef.current) inputRef.current.value = "";
    setShowSugg(false);
    brain.ask(q, history.current).then((reply) => {
      history.current.push({ role: "model", text: reply });
      setMsgs((m) => m.map((x, i) => (i === m.length - 1 && x.typing ? { role: "model", html: fmt(reply) } : x)));
    }).finally(() => setBusy(false));
  }

  // keep the log scrolled to the newest message
  useEffect(() => { const l = logRef.current; if (l) l.scrollTop = l.scrollHeight; }, [msgs]);

  useEffect(() => {
    if (!C.endpoint && !C.geminiKey) console.info("[chat] No Gemini key or endpoint set: answering from portfolio facts only. See `chat` in src/data/portfolio.js.");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Escape closes the panel
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape" && open) { toggle(false); launchRef.current && launchRef.current.focus(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  // keep the 3D keyboard from reacting to the pointer while it's over the chat
  const block = (on) => document.body.classList.toggle("kb-block", on);

  return (
    <div className={"chat" + (open ? " is-open" : "")} id="fabs" ref={rootRef} onPointerEnter={() => block(true)} onPointerLeave={() => block(false)}>
      {waNumber && (
        <a className="fab-wa" href={"https://wa.me/" + waNumber} target="_blank" rel="noopener" aria-label="Chat on WhatsApp">
          <BrandIcon name="whatsapp" />
        </a>
      )}
      <button className="chat-launch" type="button" aria-expanded={String(open)} aria-controls="chatPanel" aria-label={"Chat with " + (C.name || "Lakshmi") + ", the AI assistant"} ref={launchRef} onClick={() => toggle()}>
        <BotIcon /><i className="chat-online" aria-hidden="true"></i>
      </button>
      <section className="chat-panel" id="chatPanel" role="dialog" aria-label={"Chat with " + (C.name || "Lakshmi")} hidden={!open}>
        <div className="chat-bar">
          <span className="chat-dots" aria-hidden="true"><i></i><i></i><i></i></span>
          <span className="chat-title">{C.title}</span>
          <button className="chat-close" type="button" aria-label="Close chat" onClick={() => { toggle(false); launchRef.current && launchRef.current.focus(); }}>×</button>
        </div>
        <div className="chat-who">
          <span className="chat-who-icon"><BotIcon /></span>
          <div><b>{C.name || "Lakshmi"}</b><span>{data.profile.shortName}'s AI assistant · can make mistakes</span></div>
        </div>
        <div className="chat-log" aria-live="polite" data-lenis-prevent="" ref={logRef}>
          {msgs.map((m, i) => (
            <div key={i + (m.typing ? "t" : "")} className={"msg " + (m.role === "user" ? "msg-user" : "msg-bot")}
              {...(m.typing ? {} : { dangerouslySetInnerHTML: { __html: m.html } })}>
              {m.typing ? <span className="typing"><i></i><i></i><i></i></span> : undefined}
            </div>
          ))}
        </div>
        <div className="chat-sugg">
          {showSugg && (C.suggestions || []).map((s) => <button key={s} type="button" onClick={() => send(s)}>{s}</button>)}
        </div>
        <form className="chat-form" onSubmit={(e) => { e.preventDefault(); send(inputRef.current.value); }}>
          <input type="text" name="q" placeholder={"Ask about " + data.profile.shortName + "'s work, skills, projects…"} autoComplete="off" maxLength={500} aria-label="Your message" ref={inputRef} />
          <button type="submit" aria-label="Send">→</button>
        </form>
      </section>
    </div>
  );
}
