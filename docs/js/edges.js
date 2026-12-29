// Room taken by the system's own clock and battery, when opened from a home-screen icon.
// (In a browser tab the browser already keeps the page clear of them.)
(() => {
  const mm = m => window.matchMedia && matchMedia(`(display-mode: ${m})`).matches;
  const installed = navigator.standalone === true || mm('standalone') || mm('fullscreen');
  const root = document.documentElement;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding:env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left)';
  root.appendChild(probe);
  window.edges = () => {
    const e = { t: 0, r: 0, l: 0 };
    if (installed) {
      const c = getComputedStyle(probe), w = window.innerWidth, h = window.innerHeight;
      e.t = parseFloat(c.paddingTop) || 0; e.r = parseFloat(c.paddingRight) || 0; e.l = parseFloat(c.paddingLeft) || 0;
      // small, nearly square phone screen with the clock down the right-hand side, if it reports nothing
      if (navigator.standalone === true && !e.r && !e.l && !e.t && Math.abs(w - 466) < 8 && Math.abs(h - 678) < 12) e.r = 84;
    }
    root.style.setProperty('--sr', e.r + 'px');
    root.style.setProperty('--sl', e.l + 'px');
    root.classList.toggle('sideclock', e.r > 40 && !e.l && window.innerHeight > window.innerWidth);
    return e;
  };
  window.edges();
  window.addEventListener('resize', () => { window.edges(); setTimeout(window.edges, 350); });
})();
