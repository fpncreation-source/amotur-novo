(() => {
  const { esc, api, reveal, newsCard } = window.AMOTUR;
  const url = new URL(location.href);
  const st = { categoria: url.searchParams.get('categoria') || '', q: url.searchParams.get('q') || '', pagina: +url.searchParams.get('pagina') || 1 };
  const $lista = document.getElementById('lista'), $pager = document.getElementById('pager'), $chips = document.getElementById('chips');
  document.getElementById('q').value = st.q;

  api('/api/noticias/categorias').then((cats) => {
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
    const qs = new URLSearchParams({ pagina: st.pagina, porPagina: 9 });
    if (st.categoria) qs.set('categoria', st.categoria);
    if (st.q) qs.set('q', st.q);
    history.replaceState(null, '', '/noticias' + (qs.toString() !== 'pagina=1&porPagina=9' ? '?' + qs : ''));
    try {
      const r = await api('/api/noticias?' + qs);
      $lista.innerHTML = r.itens.length ? r.itens.map((n) => newsCard(n)).join('') : '<p class="empty" style="grid-column:1/-1">Nenhuma notícia encontrada.</p>';
      $pager.innerHTML = r.paginas > 1 ? Array.from({ length: r.paginas }, (_, i) => `<button data-p="${i + 1}" class="${i + 1 === r.pagina ? 'on' : ''}" aria-label="Página ${i + 1}">${i + 1}</button>`).join('') : '';
      reveal($lista);
    } catch { $lista.innerHTML = '<p class="empty" style="grid-column:1/-1">Não foi possível carregar as notícias.</p>'; }
  }
  carregar();
})();
