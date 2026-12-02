/* ==========================================================
   INTERACTION + SCROLL CHOREOGRAPHY
   React renders the markup; this runs once it is on the page and adds the motion:
   boot loader, Lenis smooth scroll, GSAP ScrollTrigger choreography, the light/dark theme flip
   for each section, the pinned horizontal work reel, text scramble, the pixel cursor trail,
   the portrait pixel reveal and the 3D skills keyboard.
   startEngine() returns a function that stops all of it again.
   ========================================================== */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { createScope } from "./scope.js";
import { createKeyboard } from "./keyboard.js";

gsap.registerPlugin(ScrollTrigger);

export function startEngine(SITE) {
  const scope = createScope();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const pad = (n) => (n < 10 ? "0" : "") + n;
  const html = document.documentElement, body = document.body;

  if (!reduced) html.classList.add("js-anim");
  scope.add(() => html.classList.remove("js-anim"));

  /* ---------------- the 3D keyboard ---------------- */
  const KB = createKeyboard({ keys: SITE.keyboard, soundUrl: SITE.clickSoundUrl, scope });

  /* ---------------- skills list ↔ keyboard ---------------- */
  const inv = $("#inventory");
  if (inv && SITE.skills) {
    const rowsEls = $$(".skill-row", inv);
    rowsEls.forEach((row) => {
      const area = SITE.skills[+row.getAttribute("data-area")];
      scope.on(row, "pointerenter", () => { if (KB) KB.highlight(area.tools); row.classList.add("is-lit"); });
      scope.on(row, "pointerleave", () => { if (KB) KB.clear(); row.classList.remove("is-lit"); });
      $$(".tool", row).forEach((chip) => {
        scope.on(chip, "pointerenter", () => { if (KB) KB.highlight([chip.getAttribute("data-tool")]); });
        scope.on(chip, "pointerleave", () => { if (KB) KB.highlight(area.tools); });
      });
    });
    const chipFor = (tool) => inv.querySelector('.tool[data-tool="' + tool.replace(/"/g, '\\"') + '"]');
    if (KB) {
      // hovering a key on the keyboard lights up its chip in the list
      KB.onKeyHover((tool) => {
        $$(".tool.is-lit", inv).forEach((c) => c.classList.remove("is-lit"));
        rowsEls.forEach((r) => r.classList.remove("is-key"));
        if (!tool) return;
        const chip = chipFor(tool);
        if (chip) { chip.classList.add("is-lit"); chip.closest(".skill-row").classList.add("is-key"); }
      });
      // clicking a key flashes its chip in the list
      KB.onKeyClick((tool) => {
        const chip = chipFor(tool);
        if (!chip) return;
        chip.classList.remove("is-flash"); void chip.offsetWidth; chip.classList.add("is-flash");
      });
    }
  }

  /* ---------------- keyboard sound toggle ---------------- */
  const snd = $("#sndToggle");
  if (snd && KB) {
    const paintSnd = () => {
      const m = KB.isMuted();
      snd.setAttribute("aria-pressed", String(!m));
      snd.querySelector("span").textContent = m ? "SND OFF" : "SND ON";
    };
    scope.on(snd, "click", () => { KB.setMuted(!KB.isMuted()); paintSnd(); });
    paintSnd();
  } else if (snd) { snd.style.display = "none"; }

  /* ---------------- clocks ---------------- */
  const fmtLong = new Intl.DateTimeFormat("en-GB", { timeZone: (SITE.profile && SITE.profile.timezone) || "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  const clocks = $$("[data-clock]");
  const tick = () => { const s = fmtLong.format(new Date()); clocks.forEach((c) => { c.textContent = s; }); };
  tick(); scope.interval(tick, 1000);

  /* ---------------- progress blocks ---------------- */
  const progCells = $$("#progress i");

  /* ---------------- scramble text ---------------- */
  const GLYPHS = "█▓▒░<>/\\[]{}=+*#01";
  function scramble(el, dur) {
    const final = el.getAttribute("data-final") || el.textContent;
    el.setAttribute("data-final", final);
    if (reduced) { el.textContent = final; return; }
    const start = performance.now(); dur = dur || 900;
    (function step(now) {
      if (!scope.alive) { el.textContent = final; return; }
      const p = Math.min(1, (now - start) / dur);
      let out = "";
      for (let i = 0; i < final.length; i++) {
        const ch = final[i];
        if (ch === " " || i / final.length < p) out += ch;
        else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(step); else el.textContent = final;
    })(start);
  }

  /* ---------------- portrait: pixel reveal + inspect lens ---------------- */
  const Portrait = (function () {
    const frame = $("#portraitFrame"), cv = $("#portraitCanvas"), readout = $("#pxReadout");
    if (!cv) return { setPx() {}, intro() {} };
    const ctx = cv.getContext("2d");
    const off = document.createElement("canvas"), octx = off.getContext("2d");
    let src = null, lens = null, dirty = true, dpr = 1;
    const state = { px: 64, scrollPx: 0 };

    function fallback() {
      // A pixel-art placeholder so the template looks finished without a photo.
      const c = document.createElement("canvas"); c.width = 40; c.height = 50;
      const g = c.getContext("2d");
      g.fillStyle = "#FFE98A"; g.fillRect(0, 0, 40, 50);
      for (let y = 0; y < 50; y += 1) for (let x = 0; x < 40; x += 1) {
        if ((x * 7 + y * 13) % 29 === 0) { g.fillStyle = "#FFF4C2"; g.fillRect(x, y, 1, 1); }
      }
      g.fillStyle = "#3BFF5B"; g.fillRect(4, 6, 6, 6); g.fillRect(31, 30, 4, 4);
      g.fillStyle = "#0B0B09";
      for (let yy = 0; yy < 50; yy++) for (let xx = 0; xx < 40; xx++) {
        const hx = (xx - 20) / 8.2, hy = (yy - 19) / 10;
        const head = hx * hx + hy * hy < 1;
        const sx = (xx - 20) / 17, sy2 = (yy - 50) / 15;
        const bodyShape = sx * sx + sy2 * sy2 < 1 && yy > 36;
        const neck = Math.abs(xx - 20) < 4 && yy > 26 && yy < 38;
        if (head || bodyShape || neck) g.fillRect(xx, yy, 1, 1);
      }
      g.fillStyle = "#3BFF5B"; g.fillRect(12, 41, 3, 3); // a little neon badge on the shirt
      return c;
    }

    const img = new Image();
    if (/^https?:\/\//i.test(SITE.profile.portraitUrl || "")) img.crossOrigin = "anonymous";
    img.onload = () => { src = img; dirty = true; };
    img.onerror = () => { src = fallback(); frame.classList.add("no-photo"); dirty = true; };
    img.src = SITE.profile.portraitUrl;
    scope.add(() => { img.onload = img.onerror = null; frame.classList.remove("no-photo"); });

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = cv.getBoundingClientRect();
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      dirty = true;
    }
    size();
    scope.on(window, "resize", size);

    // nudge the photo down inside its window (CSS px); the sticker sits on the window's bottom edge
    const PHOTO_SHIFT_Y = 10;
    const shiftY = () => (src instanceof HTMLImageElement ? PHOTO_SHIFT_Y * dpr : 0);
    function crop() {
      const sw = src.width, sh = src.height, cw = cv.width, ch = cv.height;
      const s = Math.max(cw / sw, ch / sh), w = cw / s, h = ch / s;
      return [(sw - w) / 2, (sh - h) * 0.3, w, h];
    }
    function drawPix(px, dx, dy, dw, dh) {
      const c = crop(), cw = cv.width, ch = cv.height;
      const w = Math.max(1, Math.ceil(cw / px)), h = Math.max(1, Math.ceil(ch / px));
      off.width = w; off.height = h;
      octx.imageSmoothingEnabled = true;
      octx.drawImage(src, c[0], c[1], c[2], c[3], 0, 0, w, h);
      ctx.imageSmoothingEnabled = false;
      if (dx === undefined) ctx.drawImage(off, 0, 0, w, h, 0, shiftY(), w * px, h * px);
      else {
        ctx.save(); ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip();
        ctx.drawImage(off, 0, 0, w, h, 0, shiftY(), w * px, h * px);
        ctx.restore();
      }
    }
    function render() {
      if (!dirty || !src) return;
      dirty = false;
      const isFallback = !(src instanceof HTMLImageElement);
      let px = Math.max(1, (state.px + state.scrollPx) * dpr);
      if (isFallback) px = Math.max(px, cv.width / 40);
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (px <= 1.2) { const c = crop(); ctx.imageSmoothingEnabled = true; ctx.drawImage(src, c[0], c[1], c[2], c[3], 0, shiftY(), cv.width, cv.height); }
      else drawPix(px);

      if (lens && !isFallback) {
        const g = 14 * dpr, L = 150 * dpr;
        const lx = Math.round((lens.x * dpr - L / 2) / g) * g, ly = Math.round((lens.y * dpr - L / 2) / g) * g;
        drawPix(g, lx, ly, L, L);
        ctx.lineWidth = 3 * dpr; ctx.strokeStyle = "#3BFF5B"; ctx.strokeRect(lx, ly, L, L);
        ctx.fillStyle = "#0B0B09"; ctx.fillRect(lx, ly + L, 96 * dpr, 20 * dpr);
        ctx.fillStyle = "#3BFF5B"; ctx.font = (10 * dpr) + "px \"Space Grotesk\", sans-serif";
        ctx.fillText("X" + Math.round(lens.x) + " Y" + Math.round(lens.y), lx + 6 * dpr, ly + L + 14 * dpr);
      }
      if (readout) readout.textContent = "PX " + Math.max(1, Math.round(px / dpr));
    }
    scope.loop(render, true);

    const stage = cv.parentElement;
    if (finePointer) {
      scope.on(stage, "pointermove", (e) => {
        const r = cv.getBoundingClientRect(); lens = { x: e.clientX - r.left, y: e.clientY - r.top }; dirty = true;
      });
      scope.on(stage, "pointerleave", () => { lens = null; dirty = true; });
    }

    return {
      intro() {
        if (reduced) { state.px = 1; dirty = true; return; }
        gsap.to(state, { px: 1, duration: 1.8, ease: "steps(14)", delay: 0.2, onUpdate: () => { dirty = true; } });
      },
      setPx(v) { state.scrollPx = v; dirty = true; }
    };
  })();

  /* ---------------- hero 3D tilt ---------------- */
  (function () {
    const frame = $("#portraitFrame"), hero = $("#hero");
    if (!frame || !finePointer || reduced) return;
    let rx = 0, ry = 0, tx = 0, ty = 0;
    scope.on(hero, "pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 14;
      ty = -((e.clientY - r.top) / r.height - 0.5) * 10;
    });
    scope.on(hero, "pointerleave", () => { tx = 0; ty = 0; });
    scope.loop(() => {
      rx += (ty - rx) * 0.08; ry += (tx - ry) * 0.08;
      frame.style.transform = "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
    }, true);
    scope.add(() => { frame.style.transform = ""; });
  })();

  /* ---------------- magnetic buttons ---------------- */
  if (finePointer && !reduced) {
    $$("[data-magnetic]").forEach((b) => {
      scope.on(b, "pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.22) + "px," + ((e.clientY - r.top - r.height / 2) * 0.3) + "px)";
      });
      scope.on(b, "pointerleave", () => { b.style.transform = ""; });
    });
  }

  /* ---------------- pixel cursor trail ---------------- */
  (function () {
    const cv = $("#trail");
    if (!cv) return;
    if (!finePointer || reduced) { cv.style.display = "none"; return; }
    const ctx = cv.getContext("2d"), cells = [], G = 14;
    let last = null, dpr = 1;
    const size = () => { dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
    size(); scope.on(window, "resize", size);
    scope.on(window, "pointermove", (e) => {
      const gx = Math.floor(e.clientX / G), gy = Math.floor(e.clientY / G), k = gx + ":" + gy;
      if (k === last) return; last = k;
      cells.push({ x: gx * G, y: gy * G, life: 1 });
      if (cells.length > 60) cells.shift();
    }, { passive: true });
    scope.loop(() => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      const dark = body.classList.contains("is-dark");
      for (let i = cells.length - 1; i >= 0; i--) {
        const c = cells[i]; c.life -= 0.045;
        if (c.life <= 0) { cells.splice(i, 1); continue; }
        ctx.globalAlpha = c.life * (dark ? 0.9 : 0.75);
        ctx.fillStyle = (i % 3 === 0) ? (dark ? "#F6F3E4" : "#0B0B09") : "#3BFF5B";
        const s = G * (0.35 + c.life * 0.65), o = (G - s) / 2;
        ctx.fillRect((c.x + o) * dpr, (c.y + o) * dpr, s * dpr, s * dpr);
      }
      ctx.globalAlpha = 1;
    }, true);
  })();

  /* ---------------- mobile nav ---------------- */
  const burger = $("#burger"), mnav = $("#mnav");
  function closeMenu() { if (!mnav) return; mnav.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); }
  if (burger) scope.on(burger, "click", () => {
    const open = !mnav.classList.contains("is-open");
    mnav.classList.toggle("is-open", open); burger.setAttribute("aria-expanded", String(open));
  });

  /* ---------------- smooth scroll (Lenis) ---------------- */
  let lenis = null;
  if (!reduced) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (t) => { lenis.raf(t * 1000); };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    scope.add(() => { gsap.ticker.remove(raf); gsap.ticker.lagSmoothing(500, 33); lenis.destroy(); });
  }
  $$("[data-link]").forEach((a) => {
    scope.on(a, "click", (e) => {
      const id = a.getAttribute("href");
      if (!id || id.charAt(0) !== "#") return;
      const target = id === "#top" ? 0 : $(id);
      if (target === null) return;
      e.preventDefault(); closeMenu();
      if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
      else if (target === 0) window.scrollTo({ top: 0, behavior: "smooth" });
      else target.scrollIntoView({ behavior: "smooth" });
    });
  });

  /* ---------------- nav: scrolled / hide on down ---------------- */
  const nav = $("#nav");
  let lastY = 0, velocity = 0;
  const fabs = $("#fabs"), footBar = $(".foot-social") || $(".foot-bar");
  const marquees = $$("[data-marquee]").map((el) => ({ el, dir: parseFloat(el.getAttribute("data-marquee")), x: 0 }));
  function onScroll() {
    const y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 40);
    nav.classList.remove("is-hidden"); // navbar stays pinned to the top
    velocity = y - lastY; lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    const on = Math.round((max > 0 ? y / max : 0) * progCells.length);
    progCells.forEach((c, i) => c.classList.toggle("on", i < on));
    // lift the floating buttons so they never cover the footer links or bar
    if (fabs && footBar) {
      const lift = Math.max(0, innerHeight - footBar.getBoundingClientRect().top);
      fabs.style.setProperty("--fab-lift", lift + "px");
    }
  }
  scope.on(window, "scroll", onScroll, { passive: true });
  scope.on(window, "resize", onScroll);
  onScroll();

  /* marquee driven by time + scroll velocity (its content is rendered twice so it loops seamlessly) */
  scope.loop(() => {
    const boost = Math.min(Math.abs(velocity) * 0.6, 30);
    velocity *= 0.9;
    marquees.forEach((m) => {
      const half = m.el.scrollWidth / 2;
      if (!half) return;
      m.x -= m.dir * (reduced ? 0 : (0.6 + boost));
      if (m.x < -half) m.x += half;
      if (m.x > 0) m.x -= half;
      m.el.style.transform = "translate3d(" + m.x + "px,0,0)";
    });
  }, true);

  /* ---------------- theme switching per section ---------------- */
  function setTheme(t) {
    body.classList.toggle("is-dark", t === "dark");
    const meta = $('meta[name="theme-color"]'); if (meta) meta.setAttribute("content", t === "dark" ? "#0B0B09" : "#FFF4C2");
  }
  /* ---------------- active nav link ---------------- */
  function activeNav(id) {
    $$(".nav-links a").forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + id));
  }

  /* ==========================================================
     GSAP CHOREOGRAPHY (all of it lives in one context, reverted on cleanup)
     ========================================================== */
  const gctx = gsap.context(() => {
    /* --- boot loader --- */
    body.classList.add("is-booting");
    const bootGrid = $("#bootGrid"), cellsBoot = [];
    (function buildBoot() {
      const cols = innerWidth < 700 ? 8 : 14, rowsN = Math.ceil(cols * innerHeight / innerWidth);
      bootGrid.style.gridTemplateColumns = "repeat(" + cols + ",1fr)";
      bootGrid.style.gridTemplateRows = "repeat(" + rowsN + ",1fr)";
      for (let i = 0; i < cols * rowsN; i++) { const c = document.createElement("i"); bootGrid.appendChild(c); cellsBoot.push(c); }
    })();
    scope.add(() => { bootGrid.innerHTML = ""; });

    const bootState = { n: 0 };
    const bootNum = $("#bootNum"), bootBar = $("#bootBar"), boot = $("#boot");
    const bootTl = gsap.timeline({ paused: true });
    bootTl.to(bootState, {
      n: 100, duration: reduced ? 0.1 : 1.3, ease: "steps(20)",
      onUpdate: () => { const v = Math.round(bootState.n); bootNum.textContent = pad(v); bootBar.style.width = v + "%"; }
    })
      .to(".boot-ui", { autoAlpha: 0, duration: 0.2 })
      .add(() => { body.classList.add("boot-done"); heroIn(); })
      .to(cellsBoot, { autoAlpha: 0, duration: 0.01, stagger: { each: 0.006, from: "random" } }, "<")
      .add(() => { if (boot) boot.style.display = "none"; body.classList.remove("is-booting"); ScrollTrigger.refresh(); });
    scope.add(() => { if (boot) boot.style.display = ""; body.classList.remove("boot-done"); });

    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise((r) => setTimeout(r, 2500))]).then(() => { if (scope.alive) bootTl.play(); });

    /* --- hero entrance --- */
    function heroIn() {
      const letters = $$("#nameBig span");
      const tl = gsap.timeline();
      tl.from(letters, { yPercent: 110, rotate: (i) => (i % 2 ? 1 : -1) * 12, autoAlpha: 0, duration: 0.9, ease: "back.out(1.6)", stagger: 0.06 })
        .to("[data-hero-in]", { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.09 }, 0.25)
        .from(".hero-visual", { y: 80, rotate: 4, autoAlpha: 0, duration: 1.1, ease: "power4.out" }, 0.1)
        .from(".sticker", { scale: 0, autoAlpha: 0, duration: 0.6, ease: "back.out(2)", stagger: 0.1 }, 0.8);
      $$(".name-tape [data-scramble]").forEach((el) => { scope.timeout(() => scramble(el, 1100), 500); });
      Portrait.intro();
    }

    /* --- hero scroll: letters drift, portrait re-pixelates --- */
    gsap.to("#nameBig span", {
      y: (i) => [-40, 30, -70, 50, -20, 80][i % 6],
      rotate: (i) => [-6, 4, -3, 8, -5, 3][i % 6],
      ease: "none",
      scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: 0.6 }
    });
    // re-pixelate the photo on scroll on large screens only; small screens keep it sharp
    gsap.matchMedia().add("(min-width: 901px)", () => {
      const st = ScrollTrigger.create({
        trigger: "#hero", start: "top top", end: "bottom top", scrub: true,
        onUpdate: (self) => Portrait.setPx(Math.round(self.progress * 26))
      });
      return () => { st.kill(); Portrait.setPx(0); };
    });
    gsap.to(".hero-visual", { yPercent: -12, ease: "none", scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: true } });

    /* --- horizontal work section (desktop) --- */
    const mm = gsap.matchMedia();
    mm.add("(min-width: 901px)", () => {
      const tr = $("#hworkTrack"), bar = $("#workBar"), idxEl = $("#workIdx");
      const cards = $$(".pcard", tr);
      const dist = () => Math.max(0, tr.scrollWidth - innerWidth);
      const tween = gsap.to(tr, {
        x: () => -dist(), ease: "none",
        scrollTrigger: {
          trigger: "#hwork", start: "top top", end: () => "+=" + dist(),
          pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: (self) => {
            bar.style.width = (self.progress * 100) + "%";
            const i = Math.min(cards.length, Math.max(1, Math.round(self.progress * (cards.length - 1)) + 1));
            idxEl.textContent = pad(i);
          }
        }
      });
      cards.forEach((c) => {
        const sprite = c.querySelector(".pcard-sprite");
        if (!sprite) return;
        gsap.from(sprite, {
          rotate: -25, scale: 0.6, ease: "none",
          scrollTrigger: { trigger: c, containerAnimation: tween, start: "left right", end: "center center", scrub: true }
        });
      });
      return () => { gsap.set(tr, { clearProps: "transform" }); };
    });
    mm.add("(max-width: 900px)", () => {
      $$(".pcard").forEach((c) => {
        gsap.from(c, { y: 60, autoAlpha: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: c, start: "top 88%" } });
      });
    });

    /* --- workbench: as the next category card slides over, the covered one shrinks back and dims --- */
    mm.add("(min-width: 901px)", () => {
      const cards = $$(".scard");
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        if (!next) return;
        gsap.to(card.querySelector(".scard-inner"), {
          scale: 0.93, "--dim": 0.36, ease: "none",
          scrollTrigger: {
            trigger: next, start: "top bottom",
            end: () => "top " + (parseFloat(getComputedStyle(next).top) || 100) + "px",
            scrub: true, invalidateOnRefresh: true
          }
        });
      });
    });

    /* --- generic reveals --- */
    ScrollTrigger.batch("[data-reveal]", {
      start: "top 88%",
      onEnter: (els) => { gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, overwrite: true }); }
    });

    /* --- section titles scramble on enter --- */
    $$(".sec-title [data-scramble]").forEach((el) => {
      el.setAttribute("data-final", el.textContent);
      ScrollTrigger.create({ trigger: el, start: "top 85%", once: true, onEnter: () => scramble(el, 900) });
    });

    /* --- approach: word-by-word scrub --- */
    const lead = $("[data-words]");
    if (lead) {
      gsap.to(lead.querySelectorAll(".w"), {
        opacity: 1, stagger: 0.1, ease: "none",
        scrollTrigger: { trigger: lead, start: "top 80%", end: "bottom 40%", scrub: true }
      });
    }

    /* --- counters --- */
    $$("[data-count]").forEach((el) => {
      const end = parseFloat(el.getAttribute("data-count")), o = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: "top 90%", once: true,
        onEnter: () => { gsap.to(o, { v: end, duration: 1.4, ease: "steps(" + Math.min(end, 24) + ")", onUpdate: () => { el.textContent = Math.round(o.v); } }); }
      });
      scope.add(() => { el.textContent = "0"; });
    });

    /* --- skills: the category in the middle of the screen pops its keys up with a glow ring --- */
    if (KB) {
      $$(".skill-row").forEach((row) => {
        const area = SITE.skills[+row.getAttribute("data-area")];
        ScrollTrigger.create({
          trigger: row, start: "top 58%", end: "bottom 58%",
          onToggle: (self) => {
            if (!self.isActive) return;
            $$(".skill-row.is-focus").forEach((r) => r.classList.remove("is-focus"));
            row.classList.add("is-focus");
            KB.setFocus(area.tools);
          }
        });
      });
      ScrollTrigger.create({
        trigger: "#inventory", start: "top 58%", end: "bottom 58%",
        onToggle: (self) => {
          if (self.isActive) return;
          $$(".skill-row.is-focus").forEach((r) => r.classList.remove("is-focus"));
          KB.clearFocus();
        }
      });
    }

    gsap.set(".skill-sprite", { scale: 0, rotate: -90 });
    ScrollTrigger.batch(".skill-sprite", {
      start: "top 88%", once: true,
      onEnter: (els) => { gsap.to(els, { scale: 1, rotate: 0, duration: 0.7, ease: "back.out(2)", stagger: 0.06 }); }
    });

    /* --- experience: pixel line fill --- */
    gsap.to("#expFill", { height: "100%", ease: "none", scrollTrigger: { trigger: ".exp-list", start: "top 60%", end: "bottom 60%", scrub: true } });

    /* --- score blocks fill --- */
    $$(".blocks").forEach((b) => {
      gsap.from(b.querySelectorAll("i"), { autoAlpha: 0, y: 8, duration: 0.25, stagger: 0.03, ease: "steps(2)", scrollTrigger: { trigger: b, start: "top 90%" } });
    });

    /* --- footer words slide --- */
    gsap.from(".foot-words span", {
      xPercent: (i) => [-30, 20, -15][i % 3], autoAlpha: 0, ease: "none",
      scrollTrigger: { trigger: ".foot", start: "top 90%", end: "center 70%", scrub: true }
    });

    /* --- themes + active nav (created after pins so positions are correct) --- */
    $$("[data-theme]").forEach((s) => {
      ScrollTrigger.create({
        trigger: s, start: "top 50%", end: "bottom 50%",
        onToggle: (self) => { if (self.isActive) setTheme(s.getAttribute("data-theme")); }
      });
    });
    const navIds = Array.from(new Set([...(SITE.nav || []).map((n) => n.id), "about", "work", "skills", "experience", "education", "contact"])).filter(Boolean);
    navIds.forEach((id) => {
      const s = document.getElementById(id);
      if (!s) return;
      ScrollTrigger.create({ trigger: s, start: "top 50%", end: "bottom 50%", onToggle: (self) => { if (self.isActive) activeNav(id); } });
    });
    ScrollTrigger.create({ trigger: "#hero", start: "top top", end: "bottom 50%", onToggle: (self) => { if (self.isActive) activeNav(""); } });
    setTheme("light");

    scope.add(() => mm.revert());
  });
  scope.add(() => { gctx.revert(); setTheme("light"); });

  const refresh = () => ScrollTrigger.refresh();
  if (document.readyState === "complete") scope.timeout(refresh, 0);
  else scope.on(window, "load", refresh);

  return () => scope.dispose();
}
