(() => {
  'use strict';
  const B = Object.fromEntries(window.BOOKS.map(b => [b.id, b]));
  const $ = s => document.querySelector(s);
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const chev = '<svg viewBox="0 0 10 16"><path d="m2 2 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const cover = b => `<div class="cover${b.title.length > 26 ? ' long' : ''}" style="--bg:${b.bg};--fg:${b.fg}">
    <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${b.art}</svg>
    <div class="ct">${esc(b.title)}<div class="ca">${esc(b.author)}</div></div></div>`;

  const shelf = s => `<div class="sec"><div class="sec-h">${esc(s.title)}${chev}</div><div class="sec-s">${esc(s.sub)}</div>
    <div class="shelf${s.ranked ? ' ranked' : ''}">${s.ids.map((id, i) => `<div class="item" data-id="${id}">${s.ranked ? `<div class="rank">${i + 1}</div>` : ''}${cover(B[id])}
      <div class="meta"><span class="pill">${B[id].open ? 'READ' : 'GET'}</span><span class="dots">···</span></div></div>`).join('')}</div></div>`;

  const explore = () => `<div class="sec"><div class="sec-h">More to Explore</div>
    <div class="cards">${window.EXPLORE.map(c => `<div class="card" style="--tint2:${c.tint}" data-id="${c.ids[1]}"><h3>${esc(c.title)}</h3><div class="fan">${c.ids.map(id => cover(B[id])).join('')}</div></div>`).join('')}</div></div>`;

  const S = window.SHELVES;
  $('#home-shelves').innerHTML = shelf(S[0]) + explore() + shelf(S[1]) + shelf(S[2]);

  const byGenre = {};
  window.BOOKS.forEach(b => (byGenre[b.genre] = byGenre[b.genre] || []).push(b.id));
  $('#store-shelves').innerHTML = Object.entries(byGenre).filter(([, ids]) => ids.length > 1)
    .map(([g, ids]) => shelf({ title: g, sub: `${ids.length} books`, ids })).join('');

  const lib = ['alice', 'treasure', 'oz', 'pan', 'holmes', 'moby'];
  $('#lib-grid').innerHTML = lib.map(id => `<div class="gcell" data-id="${id}">${cover(B[id])}<div class="g-t"><b>${B[id].open ? 'Downloaded' : 'In Cloud'}</b><span>···</span></div></div>`).join('');

  // footer note: the book and page last open in the reader, with that page's long words
  const mark = $('#mark');
  function showMark() {
    let last = null;
    try { last = JSON.parse(localStorage.getItem('last') || 'null'); } catch (e) {}
    if (!last || !last.pages || !last.pages.length) { mark.hidden = true; return; }
    mark.innerHTML = last.pages.map(pg => {
      const steps = (pg.k || '').split(',').filter(Boolean).map(x => { const [l, w] = x.split(':'); return `<span>${l ? `<b>${esc(l)}</b> ` : ''}${esc(w)}</span>`; });
      return `<div><i>p. ${pg.n}</i>${steps.join(' · ')}</div>`;
    }).join('');
    if (last.look && last.look.w) mark.innerHTML += `<div><i>p. ${last.look.n | 0}</i>looked up: ${esc(String(last.look.w))}</div>`;
    mark.innerHTML = `<div class="bk">${esc(last.title || (B[last.id] && B[last.id].title) || '')}</div>` + mark.innerHTML;
    mark.hidden = false;
  }
  showMark();
  window.addEventListener('pageshow', showMark);
  mark.addEventListener('click', () => { try { localStorage.removeItem('last'); } catch (e) {} mark.hidden = true; });

  // search
  const results = $('#results'), q = $('#q');
  const trending = ['Lewis Carroll', 'Adventure', 'Gothic', 'Jane Austen', 'Science Fiction'];
  function search() {
    const t = q.value.trim().toLowerCase();
    if (!t) { results.innerHTML = '<div class="hint">Trending</div>' + trending.map(x => `<div class="trend">${x}</div>`).join(''); return; }
    const hit = window.BOOKS.filter(b => (b.title + ' ' + b.author + ' ' + b.genre).toLowerCase().includes(t));
    results.innerHTML = hit.length ? hit.map(b => `<div class="res" data-id="${b.id}">${cover(b)}<div><div class="r-t">${esc(b.title)}</div><div class="r-a">${esc(b.author)} · ${b.genre}</div></div></div>`).join('')
      : `<div class="none">No results for “${esc(q.value)}”</div>`;
  }
  q.addEventListener('input', search); search();
  results.addEventListener('click', e => { const t = e.target.closest('.trend'); if (t) { q.value = t.textContent; search(); } });

  // tabs
  document.querySelectorAll('#tabs button').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b === btn));
    document.querySelectorAll('.view').forEach(v => { v.hidden = v.id !== 'v-' + btn.dataset.v; });
    window.scrollTo(0, 0);
  }));

  // detail sheet
  const detail = $('#detail'), body = detail.querySelector('.d-body');
  function show(id) {
    const b = B[id];
    body.innerHTML = `${cover(b)}<h2>${esc(b.title)}</h2><div class="d-a">${esc(b.author)}</div>
      ${b.open ? `<a class="d-btn" href="read.html?b=${b.id}">READ</a>` : '<button class="d-btn get">GET</button>'}
      <div class="d-note"></div>
      <div class="d-facts"><div>Genre<b>${b.genre}</b></div><div>Released<b>${b.year}</b></div><div>Length<b>${b.pages} pages</b></div></div>
      <p class="d-blurb">${esc(b.blurb)}</p>`;
    detail.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  const hide = () => { detail.hidden = true; document.body.style.overflow = ''; };
  detail.querySelector('.d-bg').addEventListener('click', hide);
  detail.querySelector('.d-x').addEventListener('click', hide);
  body.addEventListener('click', e => {
    const g = e.target.closest('.d-btn.get');
    if (!g) return;
    g.innerHTML = '<span class="spin"></span>';
    setTimeout(() => { g.className = 'd-btn off'; g.textContent = 'COMING SOON'; body.querySelector('.d-note').textContent = 'This title isn’t available in your library yet.'; }, 900);
  });
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-id]');
    if (t && !detail.contains(t)) show(t.dataset.id);
  });
  window.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
})();
