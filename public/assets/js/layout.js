// Layout compartilhado (cabeçalho, rodapé) e utilitários do site AMOTUR.
// Os dados vêm do mesmo banco do sistema de gestão (amoturapp / app.amo.tur.br).
(() => {
  // ── Conexão com o sistema de gestão (Supabase) ──
  // A chave abaixo é a chave pública do projeto (a mesma usada no app). As regras do banco
  // só liberam ao visitante: notícias publicadas, diretório de associados e contatos.
  const SB_URL = 'https://qgrtivsvwbmtxkmyxpad.supabase.co';
  const SB_KEY = 'sb_publishable_EuBYpPe33tIUrak3oiM_iA_js320XRV';
  const APP_URL = 'https://app.amo.tur.br';
  const sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { storageKey: 'amotur-site-auth' } });

  // Imagens institucionais (logo, foto do topo): por padrão as do site atual.
  const IMG = window.AMOTUR_IMG || 'https://amo.tur.br/img/';
  const atual = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';

  const svg = {
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    menu: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  };

  // ── utilitários ──
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => { const s = String(u || '').trim(); return /^(https?:\/\/|\/(?!\/)|#)/i.test(s) ? s : ''; };
  const digits = (s) => String(s || '').replace(/\D/g, '');
  const dt = (iso, opts = { day: '2-digit', month: 'short', year: 'numeric' }) => {
    if (!iso) return '';
    const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
    return d.toLocaleDateString('pt-BR', opts).replace('.', '');
  };
  const brl = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const urlInstagram = (v) => { if (!v) return ''; const s = String(v).trim(); return /^https?:\/\//.test(s) ? s : `https://instagram.com/${s.replace(/^@/, '').replace(/^instagram\.com\//, '')}`; };
  const urlSite = (v) => { if (!v) return ''; const s = String(v).trim(); return /^https?:\/\//.test(s) ? s : `https://${s}`; };
  const whatsLink = (n) => { const d = digits(n); return d ? `https://wa.me/${d.startsWith('55') ? d : '55' + d}` : ''; };

  // Contatos e dados públicos (aba Configurações do sistema de gestão)
  const configP = sb.rpc('site_config').then(({ data }) => data || {}).catch(() => ({}));

  const links = [
    ['/#sobre', 'Associação'], ['/associados', 'Associados'], ['/#governanca', 'Governança'],
    ['/#capacitacao', 'Capacitação'], ['/noticias', 'Notícias'], ['/#contato', 'Contato'],
  ];
  const logo = (arq) => `<img data-logo src="${IMG}${arq}" alt="AMOTUR">`;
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
          <a class="ico-btn hidden" id="hdr-ig" target="_blank" rel="noopener" aria-label="Instagram">${svg.ig}</a>
          <a class="ico-btn" href="/area-do-associado" aria-label="Área do associado" title="Área do associado">${svg.user}</a>
          <a class="btn btn-primary btn-sm" href="${APP_URL}/filiacao" data-filiacao>Associe-se</a>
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
    <footer class="ftr" id="rodape">
      <div class="wrap">
        <div class="cols">
          <div>${logo('amotur-logo-footer.png')}
            <p id="ftr-nome">Associação de Turismo de Amontada — unindo o trade turístico para um destino rentável, sustentável e com identidade.</p>
          </div>
          <div><h4>Destino</h4><ul>${links.slice(0, 5).map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul></div>
          <div><h4>Associado</h4><ul>
            <li><a href="/area-do-associado">Área do associado</a></li>
            <li><a href="${APP_URL}/filiacao" data-filiacao>Quero me associar</a></li>
            <li><a href="/associados">Diretório de associados</a></li>
            <li><a href="${APP_URL}" target="_blank" rel="noopener">Sistema de gestão</a></li></ul></div>
          <div><h4>Contato</h4><ul id="ftr-contato"><li>Amontada · Ceará</li></ul></div>
        </div>
        <div class="bottom"><span>Copyright © ${new Date().getFullYear()} AMOTUR. Todos os direitos reservados.</span><span id="ftr-cnpj">Amontada · Ceará · Brasil</span><span class="dev">Desenvolvimento <a href="https://www.fpncreation.com" target="_blank" rel="noopener">Fpncreation Soluções</a></span></div>
      </div>
    </footer>`;
  }
  fixLogos();

  // Lista de contatos (rodapé e seção Contato da página inicial)
  function contatosHtml(c, { icones = false } = {}) {
    const itens = [
      c.whatsapp && ['WhatsApp', `<a href="${whatsLink(c.whatsapp)}" target="_blank" rel="noopener">${esc(c.whatsapp)}</a>`],
      c.telefone && ['Telefone', `<a href="tel:+55${digits(c.telefone)}">${esc(c.telefone)}</a>`],
      c.email && ['E-mail', `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`],
      c.endereco && ['Endereço', esc(c.endereco)],
      c.horario && ['Atendimento', esc(c.horario)],
      c.instagram && ['Instagram', `<a href="${esc(urlInstagram(c.instagram))}" target="_blank" rel="noopener">${esc(String(c.instagram).replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, ''))}</a>`],
      c.facebook && ['Facebook', `<a href="${esc(urlSite(c.facebook))}" target="_blank" rel="noopener">Facebook</a>`],
    ].filter(Boolean);
    return itens.map(([r, v]) => icones ? `<div class="ct"><span>${r}</span><b>${v}</b></div>` : `<li><small style="opacity:.6">${r}</small><br>${v}</li>`).join('');
  }

  configP.then((c) => {
    const ul = document.getElementById('ftr-contato');
    const html = contatosHtml(c);
    if (ul && html) ul.innerHTML = html + (c.cidade ? `<li>${esc(c.cidade)} · Ceará</li>` : '');
    const cn = document.getElementById('ftr-cnpj');
    if (cn && c.cnpj) cn.textContent = `CNPJ ${digits(c.cnpj).replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')} · ${c.cidade || 'Amontada'} · Ceará`;
    const ig = document.getElementById('hdr-ig');
    if (ig && c.instagram) { ig.href = urlInstagram(c.instagram); ig.classList.remove('hidden'); }
    if (c.filiacao_aberta === false) document.querySelectorAll('[data-filiacao]').forEach((a) => { a.href = '/#contato'; });
  });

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

  // Colunas das notícias para listagens (sem o texto completo)
  const NOTICIA_RESUMO = 'id,slug,titulo,resumo,categoria,autor,data,imagem,destaque';

  window.AMOTUR = { sb, APP_URL, IMG, svg, esc, safeUrl, digits, dt, brl, urlInstagram, urlSite, whatsLink, configP, contatosHtml, toast, reveal, newsCard, NOTICIA_RESUMO };
  document.addEventListener('DOMContentLoaded', () => reveal());
})();
