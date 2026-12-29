// Which front page to show: the app when opened from a home-screen icon, the website in a browser.
(() => {
  const mm = m => window.matchMedia && matchMedia(`(display-mode: ${m})`).matches;
  const installed = navigator.standalone === true || mm('standalone') || mm('fullscreen') || mm('minimal-ui');
  const natural = installed ? 'app' : 'site';
  let set = null;
  try { set = localStorage.getItem('look'); } catch (e) {}
  window.LOOK = set === 'app' || set === 'site' ? set : natural;
  document.documentElement.dataset.look = window.LOOK;
  if (window.LOOK === 'app') document.title = 'Books';
  document.write(`<link rel="stylesheet" href="css/${window.LOOK === 'app' ? 'library' : 'site'}.css">`);
  window.otherLook = () => {
    const to = window.LOOK === 'app' ? 'site' : 'app';
    try { if (to === natural) localStorage.removeItem('look'); else localStorage.setItem('look', to); } catch (e) {}
    location.replace(location.pathname);
  };
  // press and hold for a second
  window.onHold = (el, fn) => {
    let t = 0, x = 0, y = 0;
    const stop = () => { clearTimeout(t); t = 0; };
    el.style.cssText += ';-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:manipulation';
    el.addEventListener('pointerdown', e => { stop(); x = e.clientX; y = e.clientY; t = setTimeout(() => { t = 0; fn(); }, 1000); });
    el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x, e.clientY - y) > 12) stop(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => el.addEventListener(k, stop));
    el.addEventListener('contextmenu', e => e.preventDefault());
  };
})();
