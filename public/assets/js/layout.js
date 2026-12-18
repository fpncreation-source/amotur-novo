// Layout compartilhado (cabeçalho, rodapé) e utilitários do site AMOTUR.
(() => {
  // Imagens institucionais: por padrão usa as do site atual.
  // Ao migrar, copie a pasta /img do amo.tur.br para public/img e troque por '/img/'.
  const IMG = window.AMOTUR_IMG || 'https://amo.tur.br/img/';
  const INSTAGRAM = 'https://www.instagram.com/amo_amontada_ceara/';
  const atual = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';

  const svg = {
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    menu: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  };

  const links = [
    ['/#sobre', 'Associação'], ['/associados', 'Associados'], ['/#governanca', 'Governança'],
    ['/#capacitacao', 'Capacitação'], ['/noticias', 'Notícias'],
  ];
  const logo = (arq, cls = '') =>
    `<img class="${cls}" data-logo src="${IMG}${arq}" alt="AMOTUR">`;
  const fixLogos = () => document.querySelectorAll('img[data-logo]').forEach((img) => {
    const fb = () => { const s = document.createElement('span'); s.textContent = 'AMOTUR';
      s.style.cssText = 'font:300 28px Outfit,sans-serif;letter-spacing:.08em;color:#faf8f4;display:inline-block'; img.replaceWith(s); };
    if (img.complete && !img.naturalWidth) fb(); else img.addEventListener('error', fb, { once: true });
  });

  const hdr = document.getElementById('hdr');
  if (hdr) {
    hdr.outerHTML = `
    <header class="hdr" id="topo">
      <div class="wrap">
        <a class="logo" href="/" aria-label="AMOTUR — página inicial">${logo('amotur-logo-header.png')}</a>
        <nav id="nav" aria-label="Principal">
          ${links.map(([h, t]) => `<a href="${h}" class="${atual === h ? 'on' : ''}">${t}</a>`).join('')}
        </nav>
        <div class="acts">
          <a class="ico-btn" href="${INSTAGRAM}" target="_blank" rel="noopener" aria-label="Instagram">${svg.ig}</a>
          <a class="ico-btn" href="/area-do-associado" aria-label="Área do associado" title="Área do associado">${svg.user}</a>
          <a class="btn btn-primary btn-sm" href="/#associe-se">Associe-se</a>
          <button class="menu-tg" aria-label="Abrir menu" aria-controls="nav" aria-expanded="false">${svg.menu}</button>
        </div>
      </div>
    </header>`;
    const h = document.querySelector('.hdr'), nav = document.getElementById('nav'), tg = h.querySelector('.menu-tg');
    tg.addEventListener('click', () => { const o = nav.classList.toggle('open'); tg.setAttribute('aria-expanded', o); });
    nav.addEventListener('click', (e) => e.target.tagName === 'A' && nav.classList.remove('open'));
    const onScroll = () => h.classList.toggle('scrolled', scrollY > 10);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  const ftr = document.getElementById('ftr');
  if (ftr) {
    ftr.outerHTML = `
    <footer class="ftr">
      <div class="wrap">
        <div class="cols">
          <div>${logo('amotur-logo-footer.png')}
            <p>Associação de Turismo de Amontada — unindo o trade turístico para um destino rentável, sustentável e com identidade.</p>
          </div>
          <div><h4>Destino</h4><ul>${links.map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul></div>
          <div><h4>Associado</h4><ul>
            <li><a href="/area-do-associado">Área do associado</a></li>
            <li><a href="/#associe-se">Quero me associar</a></li>
            <li><a href="/associados">Diretório de associados</a></li></ul></div>
          <div><h4>Institucional</h4><ul>
            <li><a href="/noticias">Notícias</a></li><li><a href="/#capacitacao">Capacitação</a></li>
            <li><a href="/#governanca">COMTUR</a></li><li><a href="https://amo.tur.br/contato/">Contato</a></li>
            <li><a href="${INSTAGRAM}" target="_blank" rel="noopener">Instagram</a></li></ul></div>
        </div>
        <div class="bottom"><span>Copyright © ${new Date().getFullYear()} AMOTUR. Todos os direitos reservados.</span><span>Amontada · Ceará · Brasil</span></div>
      </div>
    </footer>`;
  }

  fixLogos();

  // ── utilitários ──
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => { const s = String(u || ''); return /^(https?:\/\/|\/(?!\/)|#)/i.test(s) ? s : ''; };
  const dt = (iso, opts = { day: '2-digit', month: 'short', year: 'numeric' }) => {
    if (!iso) return '';
    const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
    return d.toLocaleDateString('pt-BR', opts).replace('.', '');
  };
  const brl = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  async function api(url, { method = 'GET', body, form } = {}) {
    const res = await fetch(url, {
      method, credentials: 'same-origin',
      headers: { 'X-Requested-With': 'amotur', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: form || (body ? JSON.stringify(body) : undefined),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.erro || 'Não foi possível concluir.'), { status: res.status });
    return data;
  }

  function toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200);
  }

  function reveal(root = document) {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: .12 });
    root.querySelectorAll('.rv:not(.in)').forEach((el) => io.observe(el));
  }

  function newsCard(n, feat = false) {
    return `<a class="ncard rv ${feat ? 'news-feat' : ''}" href="/noticias/${encodeURIComponent(n.slug)}">
      <div class="ph" style="background-image:url('${esc(safeUrl(n.imagem))}')">
        <span class="tag ${n.destaque ? 'badge-dest' : ''}">${n.destaque ? 'Destaque' : esc(n.categoria)}</span></div>
      <div class="bd"><time datetime="${esc(n.data)}">${dt(n.data)}${n.autor ? ' · ' + esc(n.autor) : ''}</time>
        <h3>${esc(n.titulo)}</h3><p>${esc(n.resumo)}</p><span class="more">Ler notícia →</span></div></a>`;
  }

  window.AMOTUR = { IMG, svg, esc, safeUrl, dt, brl, api, toast, reveal, newsCard };
  document.addEventListener('DOMContentLoaded', () => reveal());
})();
