(() => {
  const { sb, esc, safeUrl, urlInstagram, urlSite, reveal } = window.AMOTUR;
  let todos = [], cat = '', q = '';
  const $l = document.getElementById('lista'), $c = document.getElementById('chips');
  const ini = (n) => n.split(/\s+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || n[0].toUpperCase();

  function render() {
    $c.querySelectorAll('.chip').forEach((b) => b.classList.toggle('on', b.dataset.cat === cat));
    const l = todos.filter((a) => (!cat || a.segmento === cat) && (!q || (a.nome + ' ' + (a.localidade || '') + ' ' + (a.segmento || '')).toLowerCase().includes(q)));
    $l.innerHTML = l.length ? l.map((a) => `<div class="card rv" style="display:flex;gap:16px;align-items:center">
        ${safeUrl(a.logo_url) ? `<img src="${esc(safeUrl(a.logo_url))}" alt="" loading="lazy" style="width:56px;height:56px;object-fit:contain;border-radius:50%;background:#fff;flex:none">`
          : `<div class="ini" style="width:56px;height:56px;border-radius:50%;background:var(--c-navy);color:var(--c-white);display:grid;place-items:center;font:600 18px var(--f-head);flex:none">${esc(ini(a.nome))}</div>`}
        <div style="min-width:0"><div style="font:600 16px var(--f-head)">${esc(a.nome)}</div>
          <div style="font-size:12.5px;color:var(--c-muted)">${esc(a.segmento || 'Associado')} · ${esc(a.localidade || 'Amontada')}</div>
          ${[a.website && `<a href="${esc(urlSite(a.website))}" target="_blank" rel="noopener" style="font-size:12px;color:var(--c-accent)">site</a>`,
             a.instagram && `<a href="${esc(urlInstagram(a.instagram))}" target="_blank" rel="noopener" style="font-size:12px;color:var(--c-accent)">instagram</a>`].filter(Boolean).join(' · ')}
        </div></div>`).join('') : '<p class="empty" style="grid-column:1/-1">Nenhum associado encontrado.</p>';
    reveal($l);
  }

  sb.rpc('site_associados').then(({ data, error }) => {
    if (error) { $l.innerHTML = '<p class="empty" style="grid-column:1/-1">Não foi possível carregar os associados.</p>'; return; }
    const vistos = new Set();
    todos = (data || []).filter((a) => { const k = a.nome.toLowerCase(); if (vistos.has(k)) return false; vistos.add(k); return true; })
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const cats = [...new Set(todos.map((a) => a.segmento).filter(Boolean))].sort();
    $c.innerHTML = ['<button class="chip" data-cat="">Todos</button>', ...cats.map((c) => `<button class="chip" data-cat="${esc(c)}">${esc(c)}</button>`)].join('');
    render();
  });

  $c.addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { cat = b.dataset.cat; render(); } });
  document.getElementById('q').addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); render(); });
})();
