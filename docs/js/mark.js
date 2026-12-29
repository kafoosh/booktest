// Footer note: the book and page last open in the reader.
window.showMark = mark => {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const draw = () => {
    let last = null;
    try { last = JSON.parse(localStorage.getItem('last') || 'null'); } catch (e) {}
    if (!last || !last.pages || !last.pages.length) { mark.hidden = true; return; }
    const b = window.BOOKS.find(x => x.id === last.id);
    let h = `<div class="bk">${esc(last.title || (b && b.title) || '')}</div>` + last.pages.map(pg => {
      const steps = (pg.k || '').split(',').filter(Boolean).map(x => { const [l, w] = x.split(':'); return `<span>${l ? `<b>${esc(l)}</b> ` : ''}${esc(w)}</span>`; });
      return `<div><i>p. ${pg.n}</i>${steps.join(' · ')}</div>`;
    }).join('');
    if (last.look && last.look.w) h += `<div><i>p. ${last.look.n | 0}</i>looked up: ${esc(String(last.look.w))}</div>`;
    mark.innerHTML = h;
    mark.hidden = false;
  };
  draw();
  window.addEventListener('pageshow', draw);
  mark.addEventListener('click', () => { try { localStorage.removeItem('last'); } catch (e) {} mark.hidden = true; });
};
