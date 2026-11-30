import { useEffect, useLayoutEffect, useState } from "react";
import { loadPortfolio } from "./data/loadPortfolio.js";
import fallback from "./data/portfolio.js";
import { startEngine } from "./engine/index.js";
import Boot from "./components/Boot.jsx";
import Nav from "./components/Nav.jsx";
import Hero from "./components/Hero.jsx";
import Marquee from "./components/Marquee.jsx";
import Approach from "./components/Approach.jsx";
import Skills from "./components/Skills.jsx";
import Work from "./components/Work.jsx";
import Experience from "./components/Experience.jsx";
import Education from "./components/Education.jsx";
import Contact from "./components/Contact.jsx";
import Footer from "./components/Footer.jsx";
import Chat from "./components/Chat.jsx";

function Page({ data }) {
  // the markup is on the page: start the motion, and stop it again on unmount
  useLayoutEffect(() => startEngine(data), [data]);

  return (
    <>
      {/* background layers */}
      <div className="bg-grid" aria-hidden="true"></div>
      <canvas id="scene" aria-hidden="true"></canvas>
      <canvas id="trail" aria-hidden="true"></canvas>
      <div className="kb-tip" id="kbTip" aria-hidden="true"></div>

      <Nav data={data} />

      <main id="top">
        <Hero data={data} />
        <Marquee data={data} />
        <Approach data={data} />
        <Skills data={data} />
        <Work data={data} />
        <Experience data={data} />
        <Education data={data} />
        <Contact data={data} />
        <Footer data={data} />
      </main>

      <Chat data={data} />
    </>
  );
}

export default function App() {
  const [state, setState] = useState({ data: null, error: null });

  useEffect(() => {
    let live = true;
    loadPortfolio()
      .then(({ data, source }) => {
        if (!live) return;
        if (source !== "static") document.documentElement.dataset.source = source;
        if (data.meta) {
          document.title = data.meta.title;
          const d = document.querySelector('meta[name="description"]');
          if (d && data.meta.description) d.setAttribute("content", data.meta.description);
        }
        setState({ data, error: null });
      })
      .catch((error) => { console.error("[portfolio] could not load content:", error); if (live) setState({ data: null, error }); });
    return () => { live = false; };
  }, []);

  return (
    <>
      <Boot meta={(state.data || fallback).meta} error={state.error} />
      {state.data && <Page data={state.data} />}
    </>
  );
}
