(() => {
  'use strict';
  const qs = new URLSearchParams(location.search);
  const id = (qs.get('b') || 'alice').replace(/[^a-z0-9-]/g, '');
  const base = `books/${id}/`;
  const $ = s => document.querySelector(s);
  const pl = $('#pl'), pr = $('#pr'), spread = $('#spread'), scrub = $('#scrub'), pos = $('#pos');
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

  let book, total, cur = 1, two = false;

  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const word = w => esc(w).replace(/\u0001/g, '<i>').replace(/\u0002/g, '</i>');

  function pageHTML(n) {
    const p = book.pages[n - 1];
    if (!p) return null;
    if (p.kind === 'title') {
      return `<div class="tp"><div class="t1">Alice’s<small>Adventures in</small>Wonderland</div><div class="rule"></div>
        <div class="by">by</div><div class="au">${esc(book.author)}</div><div class="il">With illustrations by ${esc(book.illustrator)}</div><div class="yr">MDCCCLXV</div></div>`;
    }
    if (p.kind === 'contents') {
      return `<div class="cp"><h2>Contents</h2>${book.toc.map(c => `<div class="row" data-go="${c.page}"><span class="num">${c.num}</span><span>${esc(c.title)}</span><span class="dots"></span><span class="pg">${c.page}</span></div>`).join('')}</div>`;
    }
    let h = '';
    const pic = p.pic ? `<div class="pic ${p.pic.pos}"><img src="${base}${p.pic.src}" alt="" draggable="false"></div>` : '';
    if (p.pic && p.pic.pos === 'top') h += pic;
    for (const it of p.items) {
      if (typeof it === 'number') { h += `<div style="height:calc(${it}*var(--lh)*var(--u))"></div>`; continue; }
      if (it.h) { h += `<div class="ch"><b>Chapter ${it.h[0]}</b><em>${esc(it.h[1])}</em></div>`; continue; }
      if (it.o) { h += '<div class="orn">* * * * *</div>'; continue; }
      const cls = 'ln' + (it.j ? ' j' : '') + (it.v ? ' v' : '') + (it.c ? ' c' : '');
      const ind = it.i ? ` style="padding-left:calc(${it.v ? it.i : 18}*var(--u))"` : '';
      h += `<div class="${cls}"${ind}>${it.w.split(' ').map(w => `<span>${word(w)}</span>`).join('')}</div>`;
    }
    if (p.pic && p.pic.pos === 'bottom') h += pic;
    const startsChapter = p.items[0] && p.items[0].h;
    const head = startsChapter ? '' : (n % 2 === 0 ? book.title : p.head);
    return `<div class="rh">${esc(head || '')}</div><div class="tb">${h}</div><div class="fo">${n}</div>`;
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
    store.set(`pos.${id}`, cur);
  }

  function go(n) {
    n = Math.max(1, Math.min(total, n | 0));
    if (two && n - (n % 2) === cur - (cur % 2) && n !== cur) { cur = n; store.set(`pos.${id}`, cur); return; }
    if (n === cur) return;
    cur = n; render();
  }
  const step = d => {
    document.body.classList.add('hide');
    if (!two) return go(cur + d);
    const left = cur - (cur % 2) + d * 2;
    if (left > total || left < 0) return;
    go(Math.max(1, left));
  };

  function fit() {
    const g = book.geom;
    const vw = window.innerWidth, vh = window.innerHeight;
    const pad = two ? 28 : 0, padV = two ? 132 : 0;
    const u = Math.min((vw - pad) / (g.W * (two ? 2 : 1)), (vh - padV) / g.H);
    spread.style.setProperty('--u', u.toFixed(4) + 'px');
  }

  function setLayout(t, save) {
    two = t;
    document.body.classList.toggle('two', two);
    if (save) store.set('layout', two ? '2' : '1');
    fit(); render();
  }

  function initTOC() {
    $('#toc').innerHTML = book.toc.map(c => `<li data-go="${c.page}"><span>${c.num}</span><span>${esc(c.title)}</span><span>${c.page}</span></li>`).join('');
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
    st.setProperty('--mx', g.mx); st.setProperty('--top', g.top); st.setProperty('--lh', g.lh); st.setProperty('--n', g.N);
    st.setProperty('--fs', g.fs); st.setProperty('--vs', g.verse); st.setProperty('--pic', g.pic); st.setProperty('--sp', g.sp + 'em');
    document.title = book.title; $('#ttl').textContent = book.title;
    scrub.max = total;
    cur = Math.max(1, Math.min(total, +(store.get(`pos.${id}`) || 1)));
    const saved = store.get('layout');
    const auto = window.innerWidth >= 700 && window.innerWidth > window.innerHeight * 1.12;
    initTOC();
    if (document.fonts && document.fonts.load) { try { await Promise.all([document.fonts.load('15px Literata'), document.fonts.load('italic 15px Literata')]); } catch (e) {} }
    setLayout(saved ? saved === '2' : auto, false);
    // warm the picture cache so page turns never flash
    book.pages.forEach(p => { if (p.pic) { const im = new Image(); im.src = base + p.pic.src; } });
  }

  // input
  window.addEventListener('resize', () => { if (book) fit(); });
  scrub.addEventListener('input', () => go(+scrub.value));
  $('#btn-layout').addEventListener('click', e => { e.stopPropagation(); setLayout(!two, true); });
  $('#btn-toc').addEventListener('click', e => { e.stopPropagation(); openSheet(); });
  $('#sheet-x').addEventListener('click', () => { sheet.hidden = true; });
  sheet.querySelector('.sheet-bg').addEventListener('click', () => { sheet.hidden = true; });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-go]');
    if (t) { sheet.hidden = true; go(+t.dataset.go); e.stopPropagation(); }
  }, true);

  let sx = 0, sy = 0, st = 0, moved = false;
  const stage = $('#stage');
  stage.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; st = Date.now(); moved = false; });
  stage.addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) > 12 || Math.abs(e.clientY - sy) > 12) moved = true; });
  stage.addEventListener('pointerup', e => {
    if (e.target.closest('[data-go]')) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) return step(dx < 0 ? 1 : -1);
    if (moved || Date.now() - st > 600) return;
    const x = e.clientX / window.innerWidth;
    if (x < 0.3) step(-1); else if (x > 0.7) step(1); else document.body.classList.toggle('hide');
  });
  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { step(1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { step(-1); e.preventDefault(); }
    else if (e.key === 'Escape') sheet.hidden = true;
  });

  start();
})();
