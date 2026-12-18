(() => {
  const { sb, IMG, svg, esc, safeUrl, configP, contatosHtml, reveal, newsCard, NOTICIA_RESUMO } = window.AMOTUR;
  document.querySelectorAll('[data-ico]').forEach((el) => (el.outerHTML = svg[el.dataset.ico]));
  document.getElementById('hero').style.backgroundImage = `url('${IMG}bg-hero.png')`;

  // Parceiros
  const p = document.getElementById('partners');
  [['logo-amontada.png', 'Prefeitura de Amontada'], ['logo-costa-dos-ventos.png', 'Rota Costa dos Ventos'],
   ['logo-ceara.png', 'Governo do Ceará'], ['logo-brasil.png', 'Governo Federal']].forEach(([f, alt]) => {
    const img = new Image(); img.src = IMG + f; img.alt = alt; img.loading = 'lazy';
    img.addEventListener('error', () => img.remove()); p.append(img);
  });

  // Contatos e número de associados (Configurações do sistema de gestão)
  configP.then((c) => {
    const box = document.getElementById('contatos');
    const html = contatosHtml(c, { icones: true });
    box.innerHTML = `<span class="tag">Canais de atendimento</span>` + (html || '<p class="empty" style="grid-column:1/-1">Contatos em atualização.</p>');
    if (c.associados_ativos) document.getElementById('st-assoc').innerHTML = `${c.associados_ativos}<sup>+</sup>`;
  });

  // Associados (diretório público do sistema de gestão — sempre pelo nome fantasia)
  sb.rpc('site_associados').then(({ data: lista, error }) => {
    if (error || !lista || !lista.length) return document.getElementById('associados-home').classList.add('hidden');
    const ini = (n) => n.split(/\s+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || n[0].toUpperCase();
    const card = (a) => `<div class="mcard">${safeUrl(a.logo_url)
      ? `<img src="${esc(safeUrl(a.logo_url))}" alt="${esc(a.nome)}" loading="lazy" style="max-height:80px;max-width:120px;object-fit:contain">`
      : `<div><div class="ini">${esc(ini(a.nome))}</div><b>${esc(a.nome)}</b><small>${esc(a.segmento || '')}</small></div>`}</div>`;
    const embaralhado = [...lista].sort(() => Math.random() - 0.5).slice(0, 24);
    const html = embaralhado.map(card).join('');
    document.getElementById('ticker').innerHTML = html + html; // duplicado para rolagem contínua
  });

  // Últimas notícias
  sb.from('noticias').select(NOTICIA_RESUMO).eq('publicado', true).order('data', { ascending: false }).limit(4)
    .then(({ data: itens, error }) => {
      const box = document.getElementById('news-home');
      if (error) return (box.innerHTML = '<p class="empty">Não foi possível carregar as notícias.</p>');
      if (!itens.length) return (box.innerHTML = '<p class="empty">Nenhuma notícia publicada ainda.</p>');
      const feat = itens.find((n) => n.destaque) || itens[0];
      const resto = itens.filter((n) => n !== feat).slice(0, 3);
      box.innerHTML = newsCard(feat, true) + `<div class="news-grid">${resto.map((n) => newsCard(n)).join('')}</div>`;
      reveal(box);
    });
})();
