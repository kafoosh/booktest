(() => {
  'use strict';
  const BOOKS = window.BOOKS, B = Object.fromEntries(BOOKS.map(b => [b.id, b]));
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const site = document.querySelector('#site');
  document.querySelectorAll('#app,#tabs,#detail').forEach(el => el.remove());
  const cover = b => `<div class="cover${b.title.length > 26 ? ' long' : ''}" style="--bg:${b.bg};--fg:${b.fg}"><svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${b.art}</svg><div class="ct">${esc(b.title)}<div class="ca">${esc(b.author)}</div></div></div>`;
  const last = a => a === 'Arthur Conan Doyle' ? 'Doyle, Arthur Conan' : a.replace(/^(.*) (\S+)$/, '$2, $1');
  const genres = [...new Set(BOOKS.map(b => b.genre))];
  const tile = b => `<a class="tile" href="#/book/${b.id}">${cover(b)}<b>${esc(b.title)}</b><span>${esc(b.author)}</span></a>`;

  site.innerHTML = `<header class="w"><a class="logo" href="#/" draggable="false">Free<b>Reads</b></a>
      <label class="q"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m13 13 4.4 4.4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><input type="search" placeholder="Search ${BOOKS.length} free books" aria-label="Search books" autocomplete="off"></label>
      <nav><a href="#/books">Browse</a><a href="#/authors">Authors</a><a href="#/about">About</a></nav></header>
    <main></main>
    <footer class="w"><p>Public domain in the United States. Laws differ in other countries.</p><div id="note" hidden></div></footer>`;
  const main = site.querySelector('main'), q = site.querySelector('.q input');
  let genre = 'All';

  const list = () => {
    const t = q.value.trim().toLowerCase();
    return BOOKS.filter(b => (genre === 'All' || b.genre === genre) && (!t || `${b.title} ${b.author} ${b.genre}`.toLowerCase().includes(t)));
  };
  const grid = () => { const l = list(); return l.length ? l.map(tile).join('') : `<p class="none">Nothing matches “${esc(q.value.trim())}”. Try a title, an author or a genre.</p>`; };
  const shelf = () => `<div class="chips w" id="shelf">${['All', ...genres].map(g => `<button data-g="${g}"${g === genre ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"'}>${g}</button>`).join('')}</div><div class="g w">${grid()}</div>`;

  const home = () => `<div class="band w"><div><h1>Great books, no price tag.</h1><p>Every title is in the public domain in the US. Open one and start reading in your browser.</p></div>
      <div class="pile">${['jungle', 'frank', 'dracula', 'pan'].map(i => `<a href="#/book/${i}" aria-label="${esc(B[i].title)}">${cover(B[i])}</a>`).join('')}</div></div>${shelf()}`;
  const book = b => {
    const more = BOOKS.filter(x => x !== b && x.genre === b.genre).concat(BOOKS.filter(x => x !== b && x.genre !== b.genre)).slice(0, 6);
    return `<div class="book w">${cover(b)}<div class="info"><a class="tag" href="#/books/${encodeURIComponent(b.genre)}">${b.genre}</a><h1>${esc(b.title)}</h1><p class="by">${esc(b.author)}, ${b.year}</p>
        <p class="blurb">${esc(b.blurb)}</p><a class="go" href="read.html?b=${b.id}">Read online</a>
        <p class="facts">${b.pages.toLocaleString('en-US')} pages. Free, with no account.</p></div></div>
      <h2 class="w">More free books</h2><div class="g w">${more.map(tile).join('')}</div>`;
  };
  const authors = () => `<div class="text w"><h1>Authors</h1><ul class="names">${[...BOOKS].sort((a, b) => last(a.author).localeCompare(last(b.author))).map(b => `<li><b>${esc(last(b.author))}</b><a href="#/book/${b.id}">${esc(b.title)}</a><span>${b.year}</span></li>`).join('')}</ul></div>`;
  const about = () => `<div class="text w"><h1>About</h1><p>FreeReads is a small shelf of ${BOOKS.length} classic books you can read in your browser. There is nothing to buy and no account to make.</p>
      <h2>Why are they free?</h2><p>These books were first published between ${Math.min(...BOOKS.map(b => b.year))} and ${Math.max(...BOOKS.map(b => b.year))}. Their copyright has expired in the United States, so anyone there can read and share them. If you live somewhere else, check your local law first.</p>
      <h2>How do I read one?</h2><p>Choose a cover and press “Read online”. Swipe or tap the edge of the page to turn it. Your place is kept on the device you read on.</p></div>`;

  function route() {
    const [, a = '', x = ''] = location.hash.split('/');
    const b = a === 'book' && B[x];
    if (a === 'books') { const g = decodeURIComponent(x); genre = genres.includes(g) ? g : 'All'; }
    main.innerHTML = b ? book(b) : a === 'authors' ? authors() : a === 'about' ? about() : a === 'books' ? `<h1 class="w only">Browse all books</h1>${shelf()}` : home();
    document.title = b ? `${b.title} | FreeReads` : 'FreeReads';
  }
  const seen = {};
  let link = false;
  let at = location.hash;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('scroll', () => { seen[at] = window.scrollY; }, { passive: true });
  site.addEventListener('click', e => {
    const to = e.target.closest('a[href^="#"]');
    if (to && to.getAttribute('href') !== (location.hash || '#/')) { link = true; q.value = ''; }
    const g = e.target.closest('[data-g]');
    if (g) {
      genre = g.dataset.g;
      main.querySelectorAll('[data-g]').forEach(c => { c.classList.toggle('on', c === g); c.setAttribute('aria-pressed', c === g); });
      main.querySelector('.g').innerHTML = grid();
    }
    if (e.target.closest('.logo')) { q.value = ''; genre = 'All'; if (!location.hash.split('/')[1]) { route(); window.scrollTo(0, 0); } }
  });
  window.addEventListener('hashchange', () => { const y = link ? 0 : seen[location.hash] || 0; at = location.hash; route(); window.scrollTo(0, y); link = false; });
  q.addEventListener('input', () => {
    if (!main.querySelector('#shelf')) { genre = 'All'; link = true; const v = q.value; location.hash = '#/books'; q.value = v; return; }
    main.querySelector('.g').innerHTML = grid();
    const top = main.querySelector('#shelf').getBoundingClientRect().top + window.scrollY - 8;
    if (q.value.trim() && Math.abs(window.scrollY - top) > 200) window.scrollTo(0, top);
  });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') q.blur(); });
  route();
  window.showMark(site.querySelector('#note'));
  window.onHold(site.querySelector('.logo'), window.otherLook);
})();
