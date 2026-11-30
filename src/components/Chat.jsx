import { useEffect, useMemo, useRef, useState } from "react";
import { createChatBrain, fmt } from "../engine/chatBrain.js";

/* "Sabari (AI)" chat in the bottom-right corner */
export default function Chat({ data }) {
  const C = data.chat || {};
  const avatar = data.profile.avatarUrl;
  const brain = useMemo(() => createChatBrain(data), [data]);
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState("");              // "" | "is-on" | "is-gone"
  const [msgs, setMsgs] = useState([]);              // { role, html, typing? }
  const [showSugg, setShowSugg] = useState(false);
  const [busy, setBusy] = useState(false);
  const history = useRef([]);
  const greeted = useRef(false);
  const rootRef = useRef(null), logRef = useRef(null), inputRef = useRef(null), launchRef = useRef(null);

  function toggle(state) {
    const next = state === undefined ? !open : state;
    setOpen(next);
    setHint("is-gone");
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

  // show the hint bubble a few seconds after load
  useEffect(() => {
    const t = setTimeout(() => setHint((h) => (h ? h : "is-on")), 4500);
    if (!C.endpoint && !C.geminiKey) console.info("[chat] No Gemini key or endpoint set: answering from portfolio facts only. See `chat` in src/data/portfolio.js.");
    return () => clearTimeout(t);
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
    <div className={"chat" + (open ? " is-open" : "")} ref={rootRef} onPointerEnter={() => block(true)} onPointerLeave={() => block(false)}>
      <button className="chat-launch" type="button" aria-expanded={String(open)} aria-controls="chatPanel" aria-label={"Chat with " + data.profile.shortName + "'s AI"} ref={launchRef} onClick={() => toggle()}>
        <img src={avatar} alt="" width="44" height="44" /><i className="chat-dot"></i>
      </button>
      <div className={"chat-hint" + (hint ? " " + hint : "")} role="note" onClick={() => toggle(true)}>
        {String(C.hint || "").split(/\*\*(.+?)\*\*/).map((p, i) => (i % 2 ? <b key={i}>{p}</b> : p))}
        <button type="button" aria-label="Dismiss" onClick={(e) => { e.stopPropagation(); setHint("is-gone"); }}>×</button>
      </div>
      <section className="chat-panel" id="chatPanel" role="dialog" aria-label={"Chat with " + (C.name || "Sabari (AI)")} hidden={!open}>
        <div className="chat-bar">
          <span className="chat-dots" aria-hidden="true"><i></i><i></i><i></i></span>
          <span className="chat-title">{C.title}</span>
          <button className="chat-close" type="button" aria-label="Close chat" onClick={() => { toggle(false); launchRef.current && launchRef.current.focus(); }}>×</button>
        </div>
        <div className="chat-who">
          <img src={avatar} alt="" width="40" height="40" />
          <div><b>{C.name || "Sabari (AI)"}</b><span>Answers from my portfolio · can make mistakes</span></div>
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
          <input type="text" name="q" placeholder="Ask about my work, skills, projects…" autoComplete="off" maxLength={500} aria-label="Your message" ref={inputRef} />
          <button type="submit" aria-label="Send">→</button>
        </form>
      </section>
    </div>
  );
}
