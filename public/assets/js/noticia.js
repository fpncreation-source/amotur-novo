(() => {
  const { sb, esc, safeUrl, dt, reveal, newsCard, formatar, toast, NOTICIA_RESUMO } = window.AMOTUR;
  const slug = decodeURIComponent(location.pathname.split('/').filter(Boolean).pop() || '');
  const $art = document.getElementById('art');

  const naoEncontrada = () => {
    document.getElementById('titulo').textContent = 'Notícia não encontrada';
    $art.innerHTML = '<p class="empty" style="padding-top:40px">Ela pode ter sido removida. <a href="/noticias" style="color:var(--c-accent)">Ver todas as notícias</a></p>';
  };

  sb.from('noticias').select('*').eq('slug', slug).eq('publicado', true).maybeSingle().then(async ({ data: n, error }) => {
    if (error || !n) return naoEncontrada();
    document.title = `${n.titulo} – AMOTUR`;
    const md = document.createElement('meta'); md.name = 'description'; md.content = n.resumo || ''; document.head.append(md);
    document.getElementById('titulo').textContent = n.titulo;
    document.getElementById('meta').textContent = [dt(n.data, { day: '2-digit', month: 'long', year: 'numeric' }), n.categoria, n.autor && 'Por ' + n.autor].filter(Boolean).join('  ·  ');
    const img = safeUrl(n.imagem);
    $art.innerHTML = `
      ${img ? `<img class="cover" src="${esc(img)}" alt="">` : '<div style="height:40px"></div>'}
      ${n.resumo ? `<p style="font:300 22px/1.5 var(--f-head);margin-bottom:28px">${esc(n.resumo)}</p>` : ''}
      <div class="body">${formatar(n.conteudo)}</div>
      <div class="share">Compartilhar:
        <a class="btn btn-line btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(n.titulo + ' ' + location.href)}">WhatsApp</a>
        <button class="btn btn-line btn-sm" id="copiar">Copiar link</button></div>`;
    document.getElementById('copiar').onclick = () => navigator.clipboard.writeText(location.href).then(() => toast('Link copiado'));

    const { data: outras } = await sb.from('noticias').select(NOTICIA_RESUMO).eq('publicado', true).neq('id', n.id).order('data', { ascending: false }).limit(3);
    if (!outras || !outras.length) return;
    document.getElementById('outras').innerHTML = outras.map((x) => newsCard(x)).join('');
    document.getElementById('mais').hidden = false; reveal();
  }).catch(naoEncontrada);
})();
