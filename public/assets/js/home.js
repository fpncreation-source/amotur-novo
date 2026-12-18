(() => {
  const { IMG, svg, esc, api, reveal, newsCard } = window.AMOTUR;
  document.querySelectorAll('[data-ico]').forEach((el) => (el.outerHTML = svg[el.dataset.ico]));
  document.getElementById('hero').style.backgroundImage = `url('${IMG}bg-hero.png')`;

  // Parceiros
  const p = document.getElementById('partners');
  [['logo-amontada.png', 'Prefeitura de Amontada'], ['logo-costa-dos-ventos.png', 'Rota Costa dos Ventos'],
   ['logo-ceara.png', 'Governo do Ceará'], ['logo-brasil.png', 'Governo Federal']].forEach(([f, alt]) => {
    const img = new Image(); img.src = IMG + f; img.alt = alt; img.loading = 'lazy';
    img.addEventListener('error', () => img.remove()); p.append(img);
  });

  // Associados (do sistema de gestão)
  api('/api/associados').then((lista) => {
    if (!lista.length) return;
    const ini = (n) => n.split(/\s+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    const card = (a) => `<div class="mcard">${a.logo
      ? `<img src="${esc(a.logo)}" alt="${esc(a.nome)}" style="max-height:70px;width:auto">`
      : `<div><div class="ini">${esc(ini(a.nome))}</div><b>${esc(a.nome)}</b><small>${esc(a.categoria)}</small></div>`}</div>`;
    const html = lista.map(card).join('');
    document.getElementById('ticker').innerHTML = html + html; // duplicado para rolagem contínua
    if (lista.length >= 50) document.getElementById('st-assoc').innerHTML = `${lista.length}<sup>+</sup>`;
  }).catch(() => document.getElementById('associados-home').classList.add('hidden'));

  // Últimas notícias
  api('/api/noticias?porPagina=4').then(({ itens }) => {
    const box = document.getElementById('news-home');
    if (!itens.length) return (box.innerHTML = '<p class="empty">Nenhuma notícia publicada ainda.</p>');
    const feat = itens.find((n) => n.destaque) || itens[0];
    const resto = itens.filter((n) => n !== feat).slice(0, 3);
    box.innerHTML = newsCard(feat, true) + `<div class="news-grid">${resto.map((n) => newsCard(n)).join('')}</div>`;
    reveal(box);
  }).catch(() => (document.getElementById('news-home').innerHTML = '<p class="empty">Não foi possível carregar as notícias.</p>'));
})();
