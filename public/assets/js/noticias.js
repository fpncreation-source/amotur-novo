(() => {
  const { sb, esc, reveal, newsCard, NOTICIA_RESUMO } = window.AMOTUR;
  const POR_PAGINA = 9;
  const url = new URL(location.href);
  const st = { categoria: url.searchParams.get('categoria') || '', q: url.searchParams.get('q') || '', pagina: +url.searchParams.get('pagina') || 1 };
  const $lista = document.getElementById('lista'), $pager = document.getElementById('pager'), $chips = document.getElementById('chips');
  document.getElementById('q').value = st.q;

  sb.from('noticias').select('categoria').eq('publicado', true).then(({ data }) => {
    const cats = [...new Set((data || []).map((n) => n.categoria).filter(Boolean))].sort();
    $chips.insertAdjacentHTML('beforeend', cats.map((c) => `<button class="chip" data-cat="${esc(c)}">${esc(c)}</button>`).join(''));
    marcar();
  });
  const marcar = () => $chips.querySelectorAll('.chip').forEach((b) => b.classList.toggle('on', b.dataset.cat === st.categoria));
  $chips.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    st.categoria = b.dataset.cat; st.pagina = 1; carregar();
  });
  let t;
  document.getElementById('q').addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { st.q = e.target.value.trim(); st.pagina = 1; carregar(); }, 300); });
  document.getElementById('busca').addEventListener('submit', (e) => e.preventDefault());
  $pager.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { st.pagina = +b.dataset.p; carregar(); scrollTo({ top: 0, behavior: 'smooth' }); } });

  async function carregar() {
    marcar();
    const qs = new URLSearchParams();
    if (st.categoria) qs.set('categoria', st.categoria);
    if (st.q) qs.set('q', st.q);
    if (st.pagina > 1) qs.set('pagina', st.pagina);
    history.replaceState(null, '', '/noticias' + (qs.toString() ? '?' + qs : ''));

    const ini = (st.pagina - 1) * POR_PAGINA;
    let qy = sb.from('noticias').select(NOTICIA_RESUMO, { count: 'exact' }).eq('publicado', true)
      .order('data', { ascending: false }).range(ini, ini + POR_PAGINA - 1);
    if (st.categoria) qy = qy.eq('categoria', st.categoria);
    if (st.q) {
      const termo = st.q.replace(/[%_,()*]/g, ' ').trim();
      if (termo) qy = qy.or(`titulo.ilike.*${termo}*,resumo.ilike.*${termo}*,conteudo.ilike.*${termo}*`);
    }
    const { data, count, error } = await qy;
    if (error) { $lista.innerHTML = '<p class="empty" style="grid-column:1/-1">Não foi possível carregar as notícias.</p>'; return; }
    const paginas = Math.max(1, Math.ceil((count || 0) / POR_PAGINA));
    $lista.innerHTML = data.length ? data.map((n) => newsCard(n)).join('') : '<p class="empty" style="grid-column:1/-1">Nenhuma notícia encontrada.</p>';
    $pager.innerHTML = paginas > 1 ? Array.from({ length: paginas }, (_, i) => `<button data-p="${i + 1}" class="${i + 1 === st.pagina ? 'on' : ''}" aria-label="Página ${i + 1}">${i + 1}</button>`).join('') : '';
    reveal($lista);
  }
  carregar();
})();
