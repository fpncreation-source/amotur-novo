(() => {
  const { esc, safeUrl, api, reveal } = window.AMOTUR;
  let todos = [], cat = '', q = '';
  const $l = document.getElementById('lista'), $c = document.getElementById('chips');
  const ini = (n) => n.split(/\s+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  function render() {
    $c.querySelectorAll('.chip').forEach((b) => b.classList.toggle('on', b.dataset.cat === cat));
    const l = todos.filter((a) => (!cat || a.categoria === cat) && (!q || (a.nome + ' ' + a.localidade).toLowerCase().includes(q)));
    $l.innerHTML = l.length ? l.map((a) => `<div class="card rv" style="display:flex;gap:16px;align-items:center">
        ${safeUrl(a.logo) ? `<img src="${esc(safeUrl(a.logo))}" alt="" style="width:56px;height:56px;object-fit:contain;border-radius:50%;background:#fff">`
          : `<div class="mcard" style="width:56px;height:56px;padding:0;box-shadow:none;background:none"><div class="ini" style="margin:0">${esc(ini(a.nome))}</div></div>`}
        <div><div style="font:600 16px var(--f-head)">${esc(a.nome)}</div>
          <div style="font-size:12.5px;color:var(--c-muted)">${esc(a.categoria)} · ${esc(a.localidade || 'Amontada')}</div>
          ${[safeUrl(a.site) && `<a href="${esc(safeUrl(a.site))}" target="_blank" rel="noopener" style="font-size:12px;color:var(--c-accent)">site</a>`,
             a.instagram && `<a href="https://instagram.com/${esc(String(a.instagram).replace('@', ''))}" target="_blank" rel="noopener" style="font-size:12px;color:var(--c-accent)">instagram</a>`].filter(Boolean).join(' · ')}
        </div></div>`).join('') : '<p class="empty" style="grid-column:1/-1">Nenhum associado encontrado.</p>';
    reveal($l);
  }

  api('/api/associados').then((l) => {
    todos = l.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const cats = [...new Set(l.map((a) => a.categoria).filter(Boolean))].sort();
    $c.innerHTML = ['<button class="chip" data-cat="">Todos</button>', ...cats.map((c) => `<button class="chip" data-cat="${esc(c)}">${esc(c)}</button>`)].join('');
    render();
  }).catch(() => ($l.innerHTML = '<p class="empty" style="grid-column:1/-1">Não foi possível carregar os associados.</p>'));

  $c.addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { cat = b.dataset.cat; render(); } });
  document.getElementById('q').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); render(); });
})();
