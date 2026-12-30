// Room taken by the system: clock and battery, camera cut-outs, rounded corners, the home bar.
(() => {
  const mm = m => window.matchMedia && matchMedia(`(display-mode: ${m})`).matches;
  const installed = navigator.standalone === true || mm('standalone') || mm('fullscreen');
  const root = document.documentElement;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  root.appendChild(probe);
  window.edges = () => {
    const c = getComputedStyle(probe), w = window.innerWidth, h = window.innerHeight, px = v => parseFloat(v) || 0;
    const e = { t: px(c.paddingTop), r: px(c.paddingRight), b: px(c.paddingBottom), l: px(c.paddingLeft), low: false };
    // small, nearly square phone screen with the clock down the right-hand side, if it reports nothing
    if (navigator.standalone === true && !e.r && !e.l && !e.t && Math.abs(w - 466) < 8 && Math.abs(h - 678) < 12) e.r = 84;
    // a tall strip for the clock along the top: either we are told about it, or the page has been started below it
    const strip = navigator.standalone === true ? Math.max(screen.width, screen.height) - h : 0;
    e.low = installed && h > w && (e.t > 40 || (strip > 40 && strip < 140));
    root.style.setProperty('--sr', e.r + 'px');
    root.style.setProperty('--sl', e.l + 'px');
    root.classList.toggle('sideclock', e.r > 40 && !e.l && h > w);
    root.classList.toggle('low', e.low);
    return e;
  };
  window.edges();
  window.addEventListener('resize', () => { window.edges(); setTimeout(window.edges, 350); });
})();
