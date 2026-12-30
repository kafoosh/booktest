(() => {
  'use strict';
  const qs = new URLSearchParams(location.search);
  const id = (qs.get('b') || 'alice').replace(/[^a-z0-9-]/g, '');
  const base = `books/${id}/`;
  const $ = s => document.querySelector(s);
  const pl = $('#pl'), pr = $('#pr'), spread = $('#spread'), scrub = $('#scrub'), pos = $('#pos'), stage = $('#stage'), bar = $('#bar'), foot = $('#foot');
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

  let book, total, cur = 1, two = false, hideTimer = 0;
  let gloss = null, looked = null;

  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const word = w => esc(w).replace(/\u0001/g, '<i>').replace(/\u0002/g, '</i>');

  const chLabel = n => /^[IVXLC\d]+$/.test(n) ? 'Chapter ' + n : n;
  const tocNum = c => /^[IVXLC\d]+$/.test(c.num.split(' ').pop()) ? c.num.split(' ').pop() : '';
  let lastPart = ''; const partOf = c => { const p = c.num.split(' · ')[0]; if (p === lastPart) return ''; return lastPart = p; };
  const tocTitle = c => c.title || chLabel(c.num);

  function pageHTML(n) {
    const p = book.pages[n - 1];
    if (!p) return null;
    if (p.kind === 'title') {
      return `<div class="tp"><div class="t1">${book.titleHTML}</div><div class="rule"></div>
        <div class="by">by</div><div class="au">${esc(book.author)}</div>${book.illustrator ? `<div class="il">With illustrations by ${esc(book.illustrator)}</div>` : ''}<div class="yr">${book.year}</div></div>`;
    }
    if (p.kind === 'contents') {
      return `${(lastPart = '')}<div class="cp${book.toc.length > 17 ? ' many' : book.toc.length > 14 ? ' mid' : ''}"><h2>Contents</h2>${book.toc.map(c => `${(q => q ? `<div class="part">${esc(q)}</div>` : '')(c.num.includes(' · ') && partOf(c))}<div class="row" data-go="${c.page}"><span class="num">${tocNum(c)}</span><span>${esc(tocTitle(c))}</span><span class="dots"></span><span class="pg">${c.page}</span></div>`).join('')}</div>`;
    }
    let h = '';
    const pic = p.pic ? `<div class="pic ${p.pic.pos}"><img src="${base}${p.pic.src}" alt="" draggable="false"></div>` : '';
    if (p.pic && p.pic.pos === 'top') h += pic;
    for (const it of (two && p.items2) || p.items) {
      if (typeof it === 'number') { h += `<div style="height:calc(${it}*var(--lh)*var(--u))"></div>`; continue; }
      if (it.h) { h += `<div class="ch">${chLabel(it.h[0]) ? `<b>${esc(chLabel(it.h[0]))}</b>` : ''}${it.h[1] ? `<em${it.h[1].length > 36 ? ' class="long"' : ''}>${esc(it.h[1])}</em>` : ''}</div>`; continue; }
      if (it.o) { h += '<div class="orn">* * * * *</div>'; continue; }
      const cls = 'ln' + (it.j ? ' j' : '') + (it.v === 1 ? ' v' : '') + (it.c ? ' c' : '');
      const ind = it.i ? ` style="padding-left:calc(${it.v ? it.i : 18}*var(--u))"` : '';
      h += `<div class="${cls}"${ind}>${it.w.split(' ').map(w => `<span>${word(w)}</span>`).join('')}</div>`;
    }
    if (p.pic && p.pic.pos === 'bottom') h += pic;
    return `<div class="tb">${h}</div><div class="fo">${n}</div>`;
  }

  function fill(el, n) {
    const html = n >= 1 && n <= total ? pageHTML(n) : null;
    el.classList.toggle('blank', html === null);
    el.innerHTML = html || '';
    el.classList.remove('turn'); void el.offsetWidth; el.classList.add('turn');
  }

  function render() {
    if (two) {
      const left = cur - (cur % 2);
      fill(pl, left); fill(pr, left + 1);
      const a = Math.max(1, left), b = Math.min(total, left + 1);
      pos.textContent = a === b ? `Page ${a} of ${total}` : `Pages ${a}–${b} of ${total}`;
    } else {
      fill(pr, cur);
      pos.textContent = `Page ${cur} of ${total}`;
    }
    scrub.value = cur;
    remember();
  }

  // where the reader is, kept for the library page
  function remember() {
    store.set(`pos.${id}`, cur);
    const left = cur - (cur % 2);
    const shown = two ? [left, left + 1].filter(n => n >= 1 && n <= total) : [cur];
    store.set('last', JSON.stringify({ id, title: book.title, t: Date.now(), two, look: looked, pages: shown.map(n => ({ n, k: book.pages[n - 1].k || '' })) }));
  }

  function go(n) {
    n = Math.max(1, Math.min(total, n | 0));
    if (two && n - (n % 2) === cur - (cur % 2) && n !== cur) { cur = n; remember(); return; }
    if (n === cur) return;
    cur = n; render();
  }
  const step = d => {
    clearTimeout(hideTimer); bars(false);
    if (!two) return go(cur + d);
    const left = cur - (cur % 2) + d * 2;
    if (left > total || left < 0) return;
    go(Math.max(1, left));
  };

  // Size and place the page. The words (and the page number) stay clear of the clock, cut-outs and home bar;
  // while the controls are up the page draws in a little so that they never cover a line.
  function fit() {
    const g = book.geom, e = window.edges();
    const vw = stage.clientWidth, vh = stage.clientHeight;
    const w = g.W * (two ? 2 : 1), a = g.top, z = g.H - 9;   // first line, foot of the page number
    let u = Math.min(vw / w, vh / g.H), cx = vw / 2, top;
    if (e.l || e.r) {
      const l = Math.max(e.l, 12), r = Math.max(e.r, 12);
      u = Math.min(u, (vw - l - r) / (w - 2 * g.mx));
      const half = (w / 2 - g.mx) * u;
      cx = Math.max(l + half, Math.min(vw - r - half, cx));
    }
    if (e.low || e.t || e.b) {
      const t = e.t ? e.t + 6 : 10, b = Math.max(8, e.b * 0.65);
      let v = Math.min(vw / w, (vh - t - b) / (z - a));
      if (e.l || e.r) v = Math.min(u, v);
      u = v;
      top = t + (vh - t - b - (z - a) * u) * (e.low ? 0.15 : 0.5);
    } else top = (vh - g.H * u) / 2 + a * u;
    let s = 1;
    if (!document.body.classList.contains('hide')) {
      const lo = e.low ? e.t + 6 : bar.offsetHeight + 4, hi = vh - (foot.offsetHeight + (e.low ? bar.offsetHeight : 0)) - 4;
      s = Math.min(1, (hi - lo) / ((z - a) * u));
      top = Math.max(lo, Math.min(top, hi - (z - a) * u * s));
    }
    spread.style.setProperty('--u', u.toFixed(4) + 'px');
    spread.style.transform = `translate(${(cx - w * u * s / 2).toFixed(2)}px,${(top - a * u * s).toFixed(2)}px) scale(${s.toFixed(4)})`;
  }
  function bars(on) { document.body.classList.toggle('hide', !on); fit(); }

  function setLayout(t, save) {
    two = t;
    document.body.classList.toggle('two', two);
    if (save) store.set('layout', two ? '2' : '1');
    fit(); render();
  }

  function initTOC() {
    $('#toc').innerHTML = book.toc.map(c => `<li data-go="${c.page}"><span>${tocNum(c)}</span><span>${esc(tocTitle(c))}</span><span>${c.page}</span></li>`).join('');
  }
  const sheet = $('#sheet');
  const openSheet = () => {
    let curCh = null; for (const c of book.toc) if (c.page <= cur) curCh = c.page;
    sheet.querySelectorAll('li').forEach(li => li.classList.toggle('cur', +li.dataset.go === curCh));
    sheet.hidden = false;
  };

  async function start() {
    book = await (await fetch(base + 'book.json')).json();
    total = book.pages.length;
    const g = book.geom, st = document.documentElement.style;
    st.setProperty('--W', g.W); st.setProperty('--H', g.H); st.setProperty('--mx', g.mx); st.setProperty('--top', g.top); st.setProperty('--lh', g.lh); st.setProperty('--n', g.N);
    st.setProperty('--fs', g.fs); st.setProperty('--vs', g.verse); st.setProperty('--pic', g.pic); st.setProperty('--sp', g.sp + 'em');
    document.title = book.title; $('#ttl').textContent = book.title;
    scrub.max = total;
    cur = Math.max(1, Math.min(total, +(store.get(`pos.${id}`) || 1)));
    const saved = store.get('layout');
    const auto = window.innerWidth >= 700 && window.innerWidth > window.innerHeight * 1.12;
    initTOC();
    if (document.fonts && document.fonts.load) { try { await Promise.all([document.fonts.load('16px Literata'), document.fonts.load('italic 16px Literata')]); } catch (e) {} }
    setLayout(saved ? saved === '2' : auto, false);
    hideTimer = setTimeout(() => bars(false), 2600);
    requestAnimationFrame(() => requestAnimationFrame(() => spread.classList.add('ease')));
    // warm the picture cache so page turns never flash
    book.pages.forEach(p => { if (p.pic) { const im = new Image(); im.src = base + p.pic.src; } });
  }

  // input
  window.addEventListener('resize', () => { if (book) { fit(); setTimeout(fit, 350); setTimeout(fit, 1000); } });
  window.addEventListener('pageshow', () => { if (book) fit(); });
  scrub.addEventListener('input', () => go(+scrub.value));
  $('#btn-layout').addEventListener('click', e => { e.stopPropagation(); setLayout(!two, true); });
  $('#btn-toc').addEventListener('click', e => { e.stopPropagation(); openSheet(); });
  $('#sheet-x').addEventListener('click', () => { sheet.hidden = true; });
  sheet.querySelector('.sheet-bg').addEventListener('click', () => { sheet.hidden = true; });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-go]');
    if (t) { sheet.hidden = true; go(+t.dataset.go); e.stopPropagation(); }
  }, true);

  // look up: press and hold a word for its dictionary entry
  const look = $('#look');
  fetch(base + 'glossary.json').then(r => r.ok ? r.json() : null).then(g => { gloss = g; }).catch(() => {});
  function headOf(w) {
    if (!gloss) return null;
    const E = gloss.entries, F = gloss.forms || {};
    if (E[w]) return w;
    if (F[w]) return F[w];
    const tries = [[/’(s|ll|d|ve)$/, ''], [/^([^aeiou]*[aeiou][^aeiouwxy])(ed|ing|er|est)$/, '$1e'], [/s$/, ''], [/es$/, ''], [/ies$/, 'y'], [/ed$/, ''], [/d$/, ''], [/ied$/, 'y'], [/ing$/, ''], [/ing$/, 'e'], [/(.)\1ing$/, '$1'], [/(.)\1ed$/, '$1'],
      [/ily$/, 'y'], [/ly$/, ''], [/ly$/, 'le'], [/er$/, ''], [/r$/, ''], [/est$/, ''], [/st$/, '']];
    for (const [re, to] of tries) { if (!re.test(w)) continue; const c = w.replace(re, to); if (E[c]) return c; if (F[c]) return F[c]; }
    if (w.includes('-')) for (const q of w.split('-').reverse()) if (q.length > 2) { const h = headOf(q); if (h) return h; }
    return null;
  }
  function wordAt(span, x, y) {
    const clean = t => t.replace(/([A-Za-z]{2}in)’(?=[^A-Za-z]*$)/, '$1g').replace(/’s$/, '').replace(/^[^A-Za-zÀ-ɏ]+|[^A-Za-zÀ-ɏ]+$/g, '').toLowerCase();
    const parts = span.textContent.split('—');
    if (parts.length < 2) return clean(parts[0]);
    let off = 0;
    try {
      const c = document.caretRangeFromPoint ? document.caretRangeFromPoint(x, y) : null;
      if (c) { const r = document.createRange(); r.setStart(span, 0); r.setEnd(c.startContainer, c.startOffset); off = r.toString().length; }
    } catch (e) {}
    let i = 0, n = 0;
    while (i < parts.length - 1 && off > n + parts[i].length) { n += parts[i].length + 1; i++; }
    return clean(parts[i]) || clean(parts.find(clean) || '');
  }
  function lookUp(span, x, y) {
    const w = wordAt(span, x, y);
    if (!w) return false;
    const h = headOf(w), e = h && gloss.entries[h];
    const fo = span.closest('.page').querySelector('.fo'), pg = +(fo && fo.textContent) || cur;
    looked = { w, n: pg };
    remember();
    document.querySelectorAll('.page span.on').forEach(el => el.classList.remove('on'));
    span.classList.add('on');
    look.querySelector('.look-w').textContent = h || w;
    look.querySelector('.look-d').innerHTML = e ? `<i>${esc(e[0])}</i> ${esc(e[1])}` : '<span class="none">No entry found.</span>';
    look.hidden = false;
    return true;
  }
  function closeLook() { look.hidden = true; document.querySelectorAll('.page span.on').forEach(el => el.classList.remove('on')); }
  $('#look-x').addEventListener('click', closeLook);
  look.querySelector('.sheet-bg').addEventListener('click', closeLook);
  document.addEventListener('contextmenu', e => { if (e.target.closest('#stage')) e.preventDefault(); });

  let sx = 0, sy = 0, st = 0, moved = false, holdTimer = 0, held = false;
  stage.addEventListener('pointerdown', e => {
    sx = e.clientX; sy = e.clientY; st = Date.now(); moved = false; held = false;
    clearTimeout(holdTimer);
    const span = e.target.closest('.page .tb span');
    if (span) holdTimer = setTimeout(() => { if (!moved) held = lookUp(span, sx, sy); }, 480);
  });
  stage.addEventListener('pointercancel', () => clearTimeout(holdTimer));
  stage.addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) > 12 || Math.abs(e.clientY - sy) > 12) { moved = true; clearTimeout(holdTimer); } });
  stage.addEventListener('pointerup', e => {
    clearTimeout(holdTimer);
    if (held || e.target.closest('[data-go]')) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) return step(dx < 0 ? 1 : -1);
    if (moved || Date.now() - st > 600) return;
    // a tap on the page brings the controls up (or puts them away); only the outer edges turn the page
    clearTimeout(hideTimer);
    const x = e.clientX / window.innerWidth;
    if (!document.body.classList.contains('hide')) bars(false);
    else if (x < 0.13) step(-1); else if (x > 0.87) step(1); else bars(true);
  });
  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { step(1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { step(-1); e.preventDefault(); }
    else if (e.key === 'Escape') { sheet.hidden = true; closeLook(); }
  });

  start();
})();
