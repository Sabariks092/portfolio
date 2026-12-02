/* ==========================================================
   3D SKILLS KEYBOARD — "pieces → product"
   A 7x5 macro keyboard with one keycap per skill.
     hero   → assembled, resting in front of the portrait window
     scroll → keys shatter and drift along the page edges
     skills → reassembles, docked in the right column (hover = key pops up + click)
     scroll → shatters again
     footer → reassembles beside the closing words
   ========================================================== */
import * as THREE from "three";
import { SKILL_ICONS as ICONS } from "../data/icons.js";

/**
 * Builds the keyboard on <canvas id="scene">. Returns the KB api (or null without WebGL).
 * Everything it starts is registered on `scope`, so scope.dispose() tears it all down.
 */
export function createKeyboard({ keys: KEYS, soundUrl, scope }) {
  if (!KEYS || !KEYS.length) return null;

  var canvas = document.getElementById("scene");
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  if ("outputColorSpace" in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var scene = new THREE.Scene();
  var FOV = 35, CAM_Z = 22;
  var camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 140);
  camera.position.set(0, 0, CAM_Z);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3a30, 1.25));
  var key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 10, 12);
  scene.add(key);
  var fill = new THREE.DirectionalLight(0xfff4c2, 0.45);
  fill.position.set(-8, -2, 8);
  scene.add(fill);

  /* ---------- helpers ---------- */
  var seed = 20261128;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function wrap(n, m) { return ((n % m) + m) % m; }
  function lum(hex) { var c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; }

  function roundedRect(w, h, r) {
    var s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  /* ---------- geometry ---------- */
  var COLS = 7, ROWS = Math.ceil(KEYS.length / COLS);
  var TRAY_W = COLS + 0.62, TRAY_D = ROWS + 0.62;

  // keycap: rounded, bevelled, tapered towards the top (like a real cap)
  var capGeo = new THREE.ExtrudeGeometry(roundedRect(0.8, 0.8, 0.14), {
    depth: 0.34, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 3, curveSegments: 6
  });
  capGeo.rotateX(-Math.PI / 2); // extrude axis → +y
  capGeo.computeBoundingBox();
  var cb = capGeo.boundingBox, capH = cb.max.y - cb.min.y;
  (function taper() {
    var p = capGeo.attributes.position;
    for (var i = 0; i < p.count; i++) {
      var y = p.getY(i), k = (y - cb.min.y) / capH;
      var s = 1 - 0.16 * k;
      p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s);
      p.setY(i, y - cb.min.y); // base at y = 0
    }
    p.needsUpdate = true;
    capGeo.computeVertexNormals();
  })();
  var CAP_TOP = capH;
  var iconGeo = new THREE.PlaneGeometry(0.56, 0.56);
  iconGeo.rotateX(-Math.PI / 2);

  // neon glow ring that lights up in a key's socket (shared texture)
  var ringTex = (function () {
    var c = document.createElement("canvas"); c.width = c.height = 256;
    var g = c.getContext("2d"), x = 46, y = 46, w = 164, h = 164, r = 30;
    function path() {
      g.beginPath();
      g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
      g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
      g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
    }
    g.strokeStyle = "#3BFF5B"; g.shadowColor = "#3BFF5B";
    [[34, 12], [16, 9], [0, 6]].forEach(function (p) { g.shadowBlur = p[0]; g.lineWidth = p[1]; path(); g.stroke(); });
    var t = new THREE.CanvasTexture(c);
    if ("colorSpace" in t) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  var ringGeo = new THREE.PlaneGeometry(1.66, 1.66);
  ringGeo.rotateX(-Math.PI / 2);

  /* ---------- key click sound ----------
     Plays assets/sounds/key-click.wav through Web Audio.
     If the file cannot load (e.g. the page is opened straight from disk), a synthesised click is used instead. */
  var Sound = (function () {
    var SRC = soundUrl;
    var CLICK_AT = 0.04;   // the file has ~44ms of silence before the click
    var DOWN_LEN = 0.12;   // hover plays only the down-stroke, not the release
    var ctx = null, noise = null, muted = false, sample = null, raw = null;
    // fetch the file right away; decode once audio is allowed
    if (window.fetch && location.protocol !== "file:") {
      fetch(SRC).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (b) { raw = b; decode(); }).catch(function () {});
    }
    function decode() {
      if (!raw || !ctx || sample) return;
      var b = raw; raw = null;
      var done = function (buf) { sample = buf; };
      var p = ctx.decodeAudioData(b, done, function () {});
      if (p && p.then) p.then(done).catch(function () {});
    }
    try { muted = localStorage.getItem("kb-muted") === "1"; } catch (e) {}
    function ensure() {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        var len = Math.floor(ctx.sampleRate * 0.06);
        noise = ctx.createBuffer(1, len, ctx.sampleRate);
        var d = noise.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      decode();
      return ctx;
    }
    // browsers only allow audio after a click / key press / tap
    function unlock() { var c = ensure(); if (c && c.state === "suspended") c.resume().catch(function () {}); }
    ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { scope.on(window, ev, unlock, { passive: true, capture: true }); });

    function tick(c, at, freq, vol, len) {
      var n = c.createBufferSource(); n.buffer = noise;
      var bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = freq; bp.Q.value = 1.1;
      var g = c.createGain();
      g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0008, at + len);
      n.connect(bp); bp.connect(g); g.connect(c.destination);
      n.start(at); n.stop(at + len + 0.01);
    }
    // short metallic "ping" from the switch leaf — a sine that dies almost instantly
    function ping(c, at, freq, vol, len) {
      var o = c.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(freq, at);
      var g = c.createGain();
      g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0006, at + len);
      o.connect(g); g.connect(c.destination);
      o.start(at); o.stop(at + len + 0.01);
    }
    // crisp plastic clack: high-passed noise pushed through a resonant peak
    function clack(c, at, freq, vol, len) {
      var n = c.createBufferSource(); n.buffer = noise;
      var hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1800;
      var pk = c.createBiquadFilter(); pk.type = "peaking"; pk.frequency.value = freq; pk.Q.value = 6; pk.gain.value = 14;
      var g = c.createGain();
      g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0006, at + len);
      n.connect(hp); hp.connect(pk); pk.connect(g); g.connect(c.destination);
      n.start(at); n.stop(at + len + 0.01);
    }
    function playSample(kind) {
      var c = ctx, src = c.createBufferSource(), g = c.createGain();
      src.buffer = sample;
      src.playbackRate.value = 0.96 + Math.random() * 0.08; // tiny variation per press
      g.gain.value = kind === "press" ? 0.9 : 0.4;
      src.connect(g); g.connect(c.destination);
      if (kind === "press") src.start(0, CLICK_AT);
      else src.start(0, CLICK_AT, DOWN_LEN);
    }
    function render(kind) {
      if (sample) { playSample(kind); return; }
      var c = ctx, now = c.currentTime + 0.005, v = 0.94 + Math.random() * 0.12;
      if (kind === "press") {            // clicky keystroke: clack + ping, light case knock, release click
        clack(c, now, 2600 * v, 0.3, 0.014);
        ping(c, now, 3100 * v, 0.06, 0.03);
        tick(c, now + 0.006, 900 * v, 0.14, 0.03);   // dull case knock under the click
        clack(c, now + 0.062, 3300 * v, 0.12, 0.01); // key springs back up
      } else {                           // hover: one small crisp tick
        clack(c, now, 3400 * v, 0.14, 0.008);
        ping(c, now, 3900 * v, 0.025, 0.018);
      }
    }
    return {
      play: function (kind) {
        if (muted) return;
        var c = ensure();
        if (!c) return;
        if (c.state === "running") render(kind);
        else if (kind === "press") c.resume().then(function () { if (c.state === "running") render(kind); }).catch(function () {});
      },
      setMuted: function (m) { muted = !!m; try { localStorage.setItem("kb-muted", muted ? "1" : "0"); } catch (e) {} },
      isMuted: function () { return muted; },
      dispose: function () { if (ctx && ctx.close) ctx.close().catch(function () {}); }
    };
  })();

  // tray
  var trayGeo = new THREE.ExtrudeGeometry(roundedRect(TRAY_W, TRAY_D, 0.38), {
    depth: 0.42, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.1, bevelSegments: 4, curveSegments: 10
  });
  trayGeo.rotateX(-Math.PI / 2);
  trayGeo.computeBoundingBox();
  trayGeo.translate(0, -trayGeo.boundingBox.max.y + 0.12, 0); // keys poke out of the top
  var trayMat = new THREE.MeshStandardMaterial({ color: 0x151513, roughness: 0.55, metalness: 0.15 });
  var tray = new THREE.Mesh(trayGeo, trayMat);
  var rimGeo = new THREE.ShapeGeometry(roundedRect(TRAY_W + 0.34, TRAY_D + 0.34, 0.5), 10);
  rimGeo.rotateX(-Math.PI / 2);
  var rim = new THREE.Mesh(rimGeo, new THREE.MeshBasicMaterial({ color: 0x3bff5b, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  rim.position.y = -0.62;
  tray.add(rim);
  scene.add(tray);

  /* ---------- key textures ---------- */
  function drawKeyTexture(k, cv) {
    var S = cv.width, ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, S, S);
    var dark = lum(k.cap) < 0.55;
    var ink = k.cap.toUpperCase() === "#111110" || k.cap.toUpperCase() === "#181717" || k.cap.toUpperCase() === "#20232A";
    var fg = dark ? (ink && k.text ? "#3BFF5B" : "#FFFFFF") : "#0B0B09";
    ctx.fillStyle = fg;
    if (k.icon && ICONS[k.icon]) {
      var size = k.sub ? 0.56 : 0.68, sc = (S * size) / 24;
      ctx.save();
      ctx.translate((S - 24 * sc) / 2, (S - 24 * sc) / 2 - (k.sub ? S * 0.08 : 0));
      ctx.scale(sc, sc);
      ctx.fill(new Path2D(ICONS[k.icon]));
      ctx.restore();
      if (k.sub) {
        ctx.font = '600 ' + Math.round(S * 0.13) + 'px "Space Grotesk", sans-serif';
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(k.sub, S / 2, S * 0.86);
      }
    } else {
      var label = k.text || k.tool;
      var fs = S * 0.5;
      ctx.font = fs + 'px "Jersey 25", "Silkscreen", monospace';
      var w = ctx.measureText(label).width;
      if (w > S * 0.86) { fs *= (S * 0.86) / w; ctx.font = fs + 'px "Jersey 25", "Silkscreen", monospace'; }
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, S / 2, S / 2 + fs * 0.04);
    }
  }

  /* ---------- build keys ---------- */
  var keys = [];
  var neon = new THREE.Color(0x3bff5b);
  KEYS.forEach(function (k, i) {
    var col = i % COLS, row = Math.floor(i / COLS);
    var mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(k.cap), roughness: 0.42, metalness: 0.02, emissive: 0x000000 });
    var cap = new THREE.Mesh(capGeo, mat);
    var cv = document.createElement("canvas"); cv.width = cv.height = 256;
    drawKeyTexture(k, cv);
    var tex = new THREE.CanvasTexture(cv);
    if ("colorSpace" in tex) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    var icon = new THREE.Mesh(iconGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    icon.position.y = CAP_TOP + 0.004;
    cap.add(icon);
    var ringMat = new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, opacity: 0, depthWrite: false });
    var ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.02;
    ring.renderOrder = 2;
    ring.raycast = function () {}; // not hoverable
    cap.add(ring);
    cap.userData.index = i;
    scene.add(cap);
    var side = rnd() < 0.5 ? -1 : 1;
    keys.push({
      def: k, mesh: cap, mat: mat, cv: cv, tex: tex, ring: ring, ringMat: ringMat, ringA: 0, lift: 0, bounce: 0,
      local: new THREE.Vector3(col - (COLS - 1) / 2, 0, row - (ROWS - 1) / 2),
      sx: side * (0.37 + rnd() * 0.15),
      sy: rnd() * 1.3,
      sz: rnd() < 0.45 ? -26 + rnd() * 10 : -8 + rnd() * 7,
      par: 0.25 + rnd() * 0.9,
      size: 0.7 + rnd() * 0.6,
      spin: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.4),
      ph: rnd() * Math.PI * 2,
      delay: rnd(),
      press: 0, pulse: 0
    });
  });
  // redraw text keys once the pixel font has loaded
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('64px "Jersey 25"'), document.fonts.load('600 20px "Space Grotesk"')]).then(function () {
      keys.forEach(function (k) { drawKeyTexture(k.def, k.cv); k.tex.needsUpdate = true; });
    }).catch(function () {});
  }

  /* ---------- floating dust ---------- */
  var DUST = 30, dust = [];
  for (var d = 0; d < DUST; d++) {
    var s2 = rnd() < 0.5 ? -1 : 1;
    dust.push({ sx: s2 * (0.32 + rnd() * 0.24), sy: rnd() * 1.3, sz: -14 + rnd() * 9, par: 0.15 + rnd() * 0.6, ph: rnd() * 6.28, role: rnd() < 0.5 });
  }
  var dustMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), DUST);
  dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dustMesh.frustumCulled = false;
  scene.add(dustMesh);
  var cInk = new THREE.Color(0x0b0b09), cCream = new THREE.Color(0xf6f3e4), cNeon = new THREE.Color(0x3bff5b), tmpC = new THREE.Color();
  function paintDust(mix) {
    for (var j = 0; j < DUST; j++) {
      tmpC.copy(dust[j].role ? cNeon : cInk);
      if (!dust[j].role) tmpC.lerp(cCream, mix);
      dustMesh.setColorAt(j, tmpC);
    }
    dustMesh.instanceColor.needsUpdate = true;
  }
  paintDust(0);

  /* ---------- state ---------- */
  var W = 1, H = 1;
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }
  resize();
  scope.on(window, "resize", resize);

  var mouse = { x: 0, y: 0, sx: 0, sy: 0, px: -1, py: -1 };
  scope.on(window, "pointermove", function (e) {
    mouse.x = (e.clientX / W) * 2 - 1;
    mouse.y = (e.clientY / H) * 2 - 1;
    mouse.px = e.clientX; mouse.py = e.clientY;
  }, { passive: true });

  var heroEl = document.getElementById("portraitFrame");
  var dockEl = document.getElementById("kbDock");
  var footEl = document.getElementById("footAnchor");
  var heroSlotEl = document.getElementById("kbHeroSlot");   // small screens: keyboard sits below the hero copy
  var tipEl = document.getElementById("kbTip");

  /* ---------- public API: the skills list presses keys ---------- */
  var lit = {};          // tool name → true (hovering the list)
  var focus = {};        // tool name → true (category scrolled into view)
  var hoverKey = -1;
  var listeners = [], clickListeners = [];
  function toSet(tools) { var o = {}; (tools || []).forEach(function (t) { o[t] = true; }); return o; }
  var KB = {
    highlight: function (tools) { lit = toSet(tools); },
    clear: function () { lit = {}; },
    setFocus: function (tools) { focus = toSet(tools); },
    clearFocus: function () { focus = {}; },
    onKeyHover: function (fn) { listeners.push(fn); },
    onKeyClick: function (fn) { clickListeners.push(fn); },
    setMuted: Sound.setMuted,
    isMuted: Sound.isMuted
  };
  function emitHover(tool) { listeners.forEach(function (fn) { fn(tool); }); }

  // keys are clickable: canvas ignores the pointer, so check the hovered key on pointerdown
  scope.on(window, "pointerdown", function (e) {
    if (hoverKey < 0 || e.button > 0) return;
    var k = keys[hoverKey];
    k.bounce = 1;
    Sound.play("press");
    clickListeners.forEach(function (fn) { fn(k.def.tool); });
  });

  /* ---------- per-frame ---------- */
  var anchor = { x: 0, y: 0, s: 1, rx: 0.9, ry: -0.35, rz: 0.12, mode: "", init: false };
  var themeMix = 0, paintedMix = 0;
  var gQuat = new THREE.Quaternion(), gEuler = new THREE.Euler();
  var tQuat = new THREE.Quaternion(), tEuler = new THREE.Euler();
  var home = new THREE.Vector3(), scat = new THREE.Vector3(), v = new THREE.Vector3();
  var dummy = new THREE.Object3D();
  var raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
  var capMeshes = keys.map(function (k) { return k.mesh; });
  var clock = new THREE.Clock(), time = 0, nextType = 0.6, zFront = null, lastBlur = 0;

  function frame() {
    var dt = Math.min(clock.getDelta(), 0.05);
    time += reduced ? 0 : dt;

    var unit = (2 * Math.tan((FOV * Math.PI) / 360) * CAM_Z) / H;
    var viewW = W * unit, viewH = H * unit;
    var sy = window.scrollY || window.pageYOffset;

    /* --- how "assembled" we are at each stop --- */
    var hHero = clamp(sy / (H * 0.75), 0, 1);         // 0 at top → 1 after hero
    var sr = null;
    if (W < 900 && heroSlotEl) {
      sr = heroSlotEl.getBoundingClientRect();
      if (sr.width > 0) {
        // stay assembled until the slot scrolls up past the top part of the screen
        var sc = sr.top + sr.height / 2;
        hHero = clamp((H * 0.15 - sc) / (H * 0.5), 0, 1);
      } else sr = null;
    }
    var kDock = 0, dr = null;
    if (dockEl) {
      dr = dockEl.getBoundingClientRect();
      if (dr.width > 0) {
        var dc = Math.abs(dr.top + dr.height / 2 - H / 2);
        kDock = clamp((H * 0.62 - dc) / (H * 0.3), 0, 1);
      }
    }
    var fFoot = 0, fr = null;
    if (footEl) {
      fr = footEl.getBoundingClientRect();
      fFoot = clamp(1 - (fr.top + fr.height / 2 - H * 0.5) / (H * 0.7), 0, 1);
    }
    var t = hHero * (1 - kDock) * (1 - fFoot);       // 0 = assembled, 1 = shattered

    /* --- where the keyboard lives right now --- */
    var target = null, mode = "hero";
    if (kDock > 0.01 && dr) {
      mode = "dock";
      target = { x: dr.left + dr.width / 2, y: dr.top + dr.height * 0.5, s: dr.width * (W < 900 ? 0.78 : 0.9), rx: 0.92, ry: -0.42, rz: 0.1 };
    } else if (fFoot > 0.01 && fr) {
      mode = "foot";
      target = { x: fr.left + fr.width / 2, y: fr.top + fr.height / 2, s: fr.width * 0.95, rx: 0.9, ry: 0.38, rz: -0.08 };
    } else if (sr) {
      target = { x: sr.left + sr.width / 2, y: sr.top + sr.height / 2, s: Math.min(sr.width * 0.78, 500), rx: 0.86, ry: -0.3, rz: 0.08 };
    } else if (heroEl) {
      var hr = heroEl.getBoundingClientRect();
      target = W < 900
        ? { x: hr.left + hr.width * 0.5, y: hr.bottom - hr.height * 0.12, s: hr.width * 0.92, rx: 0.85, ry: -0.25, rz: 0.08 }
        : { x: hr.left - hr.width * 0.13, y: hr.bottom - hr.height * 0.13, s: hr.width * 0.8, rx: 0.86, ry: -0.38, rz: 0.12 };
    }
    if (target) {
      var tx = (target.x - W / 2) * unit, ty = -(target.y - H / 2) * unit, ts = target.s * unit;
      var snap = !anchor.init || t > 0.92 || mode !== anchor.mode && t > 0.6;
      if (snap) {
        anchor.x = tx; anchor.y = ty; anchor.s = ts;
        anchor.rx = target.rx; anchor.ry = target.ry; anchor.rz = target.rz;
        anchor.init = true; anchor.mode = mode;
      } else {
        anchor.x += (tx - anchor.x) * 0.25; anchor.y += (ty - anchor.y) * 0.25; anchor.s += (ts - anchor.s) * 0.2;
        anchor.rx += (target.rx - anchor.rx) * 0.06; anchor.ry += (target.ry - anchor.ry) * 0.06; anchor.rz += (target.rz - anchor.rz) * 0.06;
        anchor.mode = mode;
      }
    }

    /* --- assembled keyboard sits in front of the page, shattered pieces behind the text --- */
    var front = t < 0.5;
    if (front !== zFront) { canvas.style.zIndex = front ? 4 : 1; zFront = front; }

    /* --- shattered pieces go soft: a plain gaussian blur that grows with the shatter --- */
    var blurPx = t > 0.03 ? Math.pow(t, 1.2) * 3.5 : 0;
    if (Math.abs(blurPx - lastBlur) > 0.15 || (blurPx === 0 && lastBlur !== 0)) {
      canvas.style.filter = blurPx ? "blur(" + blurPx.toFixed(2) + "px)" : "none";
      lastBlur = blurPx;
    }

    /* --- theme --- */
    var want = document.body.classList.contains("is-dark") ? 1 : 0;
    themeMix += (want - themeMix) * Math.min(1, dt * 4);
    if (Math.abs(themeMix - paintedMix) > 0.01) { paintDust(themeMix); paintedMix = themeMix; }

    mouse.sx += (mouse.x - mouse.sx) * 0.05;
    mouse.sy += (mouse.y - mouse.sy) * 0.05;

    /* --- keyboard group transform --- */
    var scaleG = anchor.s / TRAY_W;
    var sway = anchor.mode === "dock" ? Math.sin(time * 0.6) * 0.07 : Math.sin(time * 0.5) * 0.04;
    gEuler.set(anchor.rx + mouse.sy * 0.12, anchor.ry + sway + mouse.sx * 0.22, anchor.rz, "XYZ");
    gQuat.setFromEuler(gEuler);
    var bob = Math.sin(time * 1.1) * scaleG * 0.12;

    /* --- hover raycast (only when assembled and the pointer is fine) --- */
    var newHover = -1;
    if (finePointer && t < 0.08 && mouse.px >= 0 && anchor.mode !== "foot" && !document.body.classList.contains("kb-block")) {
      ndc.set((mouse.px / W) * 2 - 1, -(mouse.py / H) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      var hits = raycaster.intersectObjects(capMeshes, false);
      if (hits.length) newHover = hits[0].object.userData.index;
    }
    if (newHover !== hoverKey) {
      hoverKey = newHover;
      if (hoverKey >= 0) Sound.play("hover");
      document.body.classList.toggle("kb-hover", hoverKey >= 0);
      emitHover(hoverKey >= 0 ? keys[hoverKey].def.tool : null);
      if (tipEl) tipEl.classList.toggle("is-on", hoverKey >= 0);
      if (tipEl && hoverKey >= 0) tipEl.textContent = keys[hoverKey].def.tool;
    }
    if (tipEl && hoverKey >= 0) tipEl.style.transform = "translate(" + (mouse.px + 16) + "px," + (mouse.py + 18) + "px)";

    /* --- idle typing: random key taps while assembled and nobody is hovering --- */
    var anyLit = hoverKey >= 0 || Object.keys(lit).length > 0;
    nextType -= dt;
    if (nextType <= 0 && t < 0.1 && !anyLit && !reduced) {
      keys[(rnd() * keys.length) | 0].pulse = 1;
      nextType = 0.14 + rnd() * 0.32;
    }

    /* --- keys --- */
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var ti = ease(clamp(t * 1.45 - k.delay * 0.45, 0, 1));
      var isHover = i === hoverKey, isLit = !!lit[k.def.tool], isFocus = !!focus[k.def.tool];
      k.pulse = Math.max(0, k.pulse - dt * 4.5);
      k.bounce = Math.max(0, k.bounce - dt * 3.2);

      // keys pop UP (never press down): hover > list hover > scrolled category > idle taps
      var liftTarget = isHover ? 1 : isLit ? 0.85 : isFocus ? 0.7 : k.pulse * 0.4;
      k.lift += (liftTarget - k.lift) * Math.min(1, dt * 14);
      var liftY = 0.36 * k.lift + 0.26 * Math.sin(k.bounce * Math.PI);

      // glow ring stays in the socket while the key rises out of it
      var ringTarget = isHover || isLit || isFocus ? 1 : 0;
      k.ringA += (ringTarget - k.ringA) * Math.min(1, dt * 9);
      k.ringMat.opacity = k.ringA * (1 - ti) * (0.78 + 0.22 * Math.sin(time * 5 + i));
      k.ring.visible = k.ringMat.opacity > 0.01;
      k.ring.position.y = 0.14 - liftY; // just above the tray surface
      k.ring.scale.setScalar(1 + 0.05 * Math.sin(time * 5 + i) * k.ringA);

      // home: position inside the tray
      home.set(k.local.x, liftY, k.local.z).multiplyScalar(scaleG).applyQuaternion(gQuat);
      home.x += anchor.x; home.y += anchor.y + bob; home.z += 0;

      // scattered: drifting along the edges, with scroll parallax
      var depth = (CAM_Z - k.sz) / CAM_Z;
      var range = viewH * 1.3 * depth;
      scat.set(
        k.sx * viewW * depth + Math.sin(time * 0.3 + k.ph) * 0.4,
        wrap(k.sy * range + sy * unit * k.par, range) - range / 2 + Math.cos(time * 0.4 + k.ph) * 0.3,
        k.sz
      );

      v.copy(home).lerp(scat, ti);
      k.mesh.position.copy(v);
      tEuler.set(k.spin.x * time + k.ph, k.spin.y * time + k.ph, k.spin.z * time);
      tQuat.setFromEuler(tEuler);
      k.mesh.quaternion.copy(gQuat).slerp(tQuat, ti);
      var sScat = Math.max(0.5, unit * 46) * k.size;
      k.mesh.scale.setScalar(scaleG + (sScat - scaleG) * ti);

      var glow = isHover || isLit ? 0.12 : isFocus ? 0.06 : k.pulse * 0.08; // keep brand colours true
      k.mat.emissive.copy(neon).multiplyScalar(glow);
    }

    /* --- tray: collapses as the keys fly off --- */
    var tt = ease(clamp(t * 1.7, 0, 1));
    tray.visible = tt < 0.995;
    if (tray.visible) {
      tray.position.set(anchor.x, anchor.y + bob, 0);
      dummy.quaternion.copy(gQuat);
      tEuler.set(0.6 * tt, 1.2 * tt, -0.4 * tt);
      tQuat.setFromEuler(tEuler);
      tray.quaternion.copy(gQuat).multiply(tQuat);
      tray.scale.setScalar(scaleG * (1 - tt));
    }

    /* --- dust --- */
    var dRange = viewH * 1.3;
    for (var j = 0; j < DUST; j++) {
      var p = dust[j];
      dummy.position.set(p.sx * viewW * 1.4, wrap(p.sy * dRange + sy * unit * p.par, dRange) - dRange / 2, p.sz);
      dummy.rotation.set(time * 0.6 + p.ph, time * 0.4 + p.ph, 0);
      dummy.scale.setScalar(Math.max(0.08, unit * 5));
      dummy.updateMatrix();
      dustMesh.setMatrixAt(j, dummy.matrix);
    }
    dustMesh.instanceMatrix.needsUpdate = true;

    camera.position.x = mouse.sx * 0.5;
    camera.position.y = -mouse.sy * 0.35;
    camera.lookAt(camera.position.x * 0.5, camera.position.y * 0.5, 0);

    renderer.render(scene, camera);
  }
  scope.loop(frame);

  scope.add(function () {
    Sound.dispose();
    scene.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      var mats = o.material ? [].concat(o.material) : [];
      mats.forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
    });
    ringTex.dispose();
    renderer.dispose();
    canvas.style.zIndex = ""; canvas.style.filter = "";
    document.body.classList.remove("kb-hover");
  });

  return KB;
}
