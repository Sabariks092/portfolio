/* Tracks everything the engine starts (listeners, animation loops, timers) so it can all be
   stopped again when React unmounts the page (or during hot reload in development). */
export function createScope() {
  const cleanups = [];
  let alive = true;
  return {
    get alive() { return alive; },
    on(target, type, fn, opts) {
      target.addEventListener(type, fn, opts);
      cleanups.push(() => target.removeEventListener(type, fn, opts));
    },
    /* runs fn every animation frame; with `now`, the first call happens immediately */
    loop(fn, now) {
      let id = 0;
      const step = (t) => { if (!alive) return; fn(t); id = requestAnimationFrame(step); };
      if (now) step(performance.now()); else id = requestAnimationFrame(step);
      cleanups.push(() => cancelAnimationFrame(id));
    },
    interval(fn, ms) { const id = setInterval(fn, ms); cleanups.push(() => clearInterval(id)); },
    timeout(fn, ms) { const id = setTimeout(fn, ms); cleanups.push(() => clearTimeout(id)); },
    add(fn) { cleanups.push(fn); },
    dispose() {
      alive = false;
      while (cleanups.length) { try { cleanups.pop()(); } catch (e) { /* keep going */ } }
    }
  };
}
