(() => {
  const { IMG, esc, safeUrl, dt, brl, api, toast } = window.AMOTUR;
  const $ = (id) => document.getElementById(id);
  document.getElementById('auth-side').style.backgroundImage = `url('${IMG}bg-hero.png')`;

  let D = null, aba = location.hash.slice(1) || 'geral';

  const STATUS = {
    adimplente: ['st-ok', 'Adimplente'], pendente: ['st-warn', 'Pendência financeira'],
    inadimplente: ['st-err', 'Inadimplente'], suspenso: ['st-err', 'Suspenso'],
  };
  const MENS = { pago: ['st-ok', 'Pago'], aberto: ['st-warn', 'Em aberto'], vencido: ['st-err', 'Vencido'] };
  const pill = ([c, t]) => `<span class="status ${c}">${esc(t)}</span>`;
  const statusMens = (m) => (m.status === 'aberto' && new Date(m.vencimento + 'T23:59:59') < new Date() ? 'vencido' : m.status);

  // ── fluxo ──
  async function iniciar() {
    try {
      D = await api('/api/associado/painel');
      $('v-login').classList.add('hidden'); $('v-painel').classList.remove('hidden');
      cabecalho(); render();
    } catch (e) {
      $('v-painel').classList.add('hidden'); $('v-login').classList.remove('hidden');
      if (e.status && e.status !== 401) erroLogin(e.message);
    }
  }
  const erroLogin = (m) => { const el = $('login-err'); el.textContent = m; el.classList.remove('hidden'); };

  $('f-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'Entrando…';
    $('login-err').classList.add('hidden');
    try {
      await api('/api/associado/login', { method: 'POST', body: { login: $('login').value, senha: $('senha').value } });
      $('senha').value = ''; await iniciar();
    } catch (err) { erroLogin(err.message); }
    btn.disabled = false; btn.textContent = 'Acessar minha área';
  });
  $('sair').addEventListener('click', async () => { await api('/api/associado/logout', { method: 'POST' }).catch(() => {}); D = null; location.hash = ''; iniciar(); });
  $('tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { aba = b.dataset.tab; history.replaceState(null, '', '#' + aba); render(); } });

  function cabecalho() {
    const p = D.perfil;
    $('p-nome').textContent = p.nomeFantasia;
    $('p-meta').textContent = [p.categoria, p.localidade, p.associadoDesde && 'Associado desde ' + dt(p.associadoDesde, { month: 'long', year: 'numeric' })].filter(Boolean).join('  ·  ');
    const [c, t] = STATUS[p.situacao] || ['st-warn', p.situacao || '—'];
    $('p-status').className = 'status ' + c; $('p-status').textContent = t;
  }

  function render() {
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === aba));
    ($('painel').innerHTML = (V[aba] || V.geral)()); bind[aba]?.();
  }

  // ── views ──
  const proximos = () => D.eventos.filter((e) => new Date(e.data) >= new Date()).sort((a, b) => a.data.localeCompare(b.data));
  const abertas = () => D.financeiro.filter((m) => m.status !== 'pago');

  const evItem = (e, acao = true) => {
    const d = new Date(e.data);
    return `<li><div class="ev"><div class="ev-date"><b>${d.getDate()}</b><span>${dt(e.data, { month: 'short' })}</span></div>
      <div><div class="t">${esc(e.titulo)}</div><div class="s">${esc(e.tipo)} · ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · ${esc(e.local)}</div>
      ${acao && e.vagasRestantes != null ? `<div class="s">${e.vagasRestantes} vaga(s) restante(s)</div>` : ''}</div></div>
      ${acao ? (e.inscrito
        ? `<button class="btn btn-line btn-sm" data-cancelar="${esc(e.id)}">✓ Inscrito · cancelar</button>`
        : `<button class="btn btn-primary btn-sm" data-inscrever="${esc(e.id)}" ${e.vagasRestantes === 0 ? 'disabled' : ''}>${e.vagasRestantes === 0 ? 'Esgotado' : 'Inscrever-se'}</button>`)
      : (e.inscrito ? '<span class="status st-ok">Inscrito</span>' : '')}</li>`;
  };

  const V = {
    geral() {
      const ab = abertas(), prox = proximos();
      const nm = ab.sort((a, b) => a.vencimento.localeCompare(b.vencimento))[0];
      return `<div class="grid3">
        <div class="card kpi"><div class="lbl">Situação</div><div class="val">${esc((STATUS[D.perfil.situacao] || [, D.perfil.situacao])[1])}</div><div class="hint">${esc(D.perfil.plano || '')}</div></div>
        <div class="card kpi"><div class="lbl">Próxima mensalidade</div><div class="val">${nm ? brl(nm.valor) : 'Em dia'}</div><div class="hint">${nm ? 'Vence em ' + dt(nm.vencimento) : 'Nenhuma cobrança em aberto'}</div></div>
        <div class="card kpi"><div class="lbl">Próximo evento</div><div class="val" style="font-size:20px;line-height:1.3">${prox[0] ? esc(prox[0].titulo) : '—'}</div><div class="hint">${prox[0] ? dt(prox[0].data, { day: '2-digit', month: 'long' }) : 'Nenhum evento agendado'}</div></div>
      </div>
      <div class="grid2" style="margin-top:20px">
        <div class="card"><h3>Comunicados da diretoria</h3>${D.comunicados.length ? `<ul class="list">${D.comunicados.map((c) =>
          `<li><div><div class="t">${esc(c.titulo)}</div><div class="s">${esc(c.texto)}</div></div><span class="s" style="white-space:nowrap">${dt(c.data)}</span></li>`).join('')}</ul>` : '<p class="empty">Nenhum comunicado.</p>'}</div>
        <div class="card"><h3>Agenda <a href="#eventos" data-go="eventos" style="color:var(--c-accent);font:600 11px var(--f-body);letter-spacing:.08em;text-transform:uppercase">ver todos</a></h3>${prox.length ? `<ul class="list">${prox.slice(0, 3).map((e) => evItem(e, false)).join('')}</ul>` : '<p class="empty">Sem eventos futuros.</p>'}</div>
      </div>`;
    },
    financeiro() {
      const ab = abertas();
      return `${ab.map((m) => `<div class="card" style="margin-bottom:20px;border-left:3px solid var(--c-warn)">
          <h3>Mensalidade ${esc(m.competencia)} ${pill(MENS[statusMens(m)] || MENS.aberto)}</h3>
          <p style="margin:0">Valor <b>${brl(m.valor)}</b> · vencimento <b>${dt(m.vencimento)}</b></p>
          ${m.pix ? `<div class="pix" id="pix-${esc(m.id)}">${esc(m.pix)}</div>` : ''}
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            ${m.pix ? `<button class="btn btn-primary btn-sm" data-pix="${esc(m.id)}">Copiar PIX copia e cola</button>` : ''}
            ${safeUrl(m.linkPagamento) && m.linkPagamento !== '#' ? `<a class="btn btn-line btn-sm" href="${esc(safeUrl(m.linkPagamento))}" target="_blank" rel="noopener">Abrir boleto</a>` : ''}
          </div></div>`).join('')}
        <div class="card"><h3>Histórico de mensalidades</h3>${D.financeiro.length ? `
          <table class="tbl"><thead><tr><th>Competência</th><th class="hide-sm">Vencimento</th><th class="hide-sm">Pagamento</th><th class="num">Valor</th><th>Situação</th></tr></thead><tbody>
          ${D.financeiro.map((m) => `<tr><td>${esc(m.competencia)}</td><td class="hide-sm">${dt(m.vencimento)}</td><td class="hide-sm">${m.pagoEm ? dt(m.pagoEm) : '—'}</td>
            <td class="num">${brl(m.valor)}</td><td>${pill(MENS[statusMens(m)] || MENS.aberto)}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">Nenhum lançamento.</p>'}</div>`;
    },
    eventos() {
      const prox = proximos(), passados = D.eventos.filter((e) => new Date(e.data) < new Date());
      return `<div class="card"><h3>Próximos eventos</h3>${prox.length ? `<ul class="list">${prox.map((e) => evItem(e)).join('')}</ul>` : '<p class="empty">Nenhum evento futuro.</p>'}</div>
        ${passados.length ? `<div class="card" style="margin-top:20px"><h3>Eventos anteriores</h3><ul class="list">${passados.map((e) => evItem(e, false)).join('')}</ul></div>` : ''}`;
    },
    documentos() {
      return `<div class="card"><h3>Documentos da associação</h3>${D.documentos.length ? `<ul class="list">${D.documentos.sort((a, b) => b.data.localeCompare(a.data)).map((d) =>
        `<li><div><div class="t">${esc(d.titulo)}</div><div class="s">${esc(d.tipo)} · ${dt(d.data)}</div></div>
         ${safeUrl(d.url) ? `<a class="btn btn-line btn-sm" href="${esc(safeUrl(d.url))}" target="_blank" rel="noopener">Abrir</a>` : ''}</li>`).join('')}</ul>` : '<p class="empty">Nenhum documento disponível.</p>'}</div>`;
    },
    dados() {
      const p = D.perfil, f = (k, l, t = 'text') => `<div class="field"><label for="d-${k}">${l}</label><input id="d-${k}" name="${k}" type="${t}" value="${esc(p[k] || '')}"></div>`;
      const ro = (l, v) => `<div class="field"><label>${l}</label><input value="${esc(v || '')}" disabled></div>`;
      return `<div class="grid2"><form class="card" id="f-dados"><h3>Dados de contato</h3>
          <div class="alert ok hidden" id="dados-ok">Dados atualizados no sistema de gestão.</div>
          <div class="alert err hidden" id="dados-err"></div>
          ${f('responsavel', 'Responsável')}<div class="row2">${f('email', 'E-mail', 'email')}${f('telefone', 'Telefone', 'tel')}</div>
          <div class="row2">${f('site', 'Site', 'url')}${f('instagram', 'Instagram')}</div>
          <button class="btn btn-primary" type="submit">Salvar alterações</button></form>
        <div class="card"><h3>Cadastro</h3>${ro('Razão social', p.razaoSocial)}${ro('CNPJ', p.cnpj)}${ro('Categoria', p.categoria)}${ro('Localidade', p.localidade)}
          <p class="s" style="font-size:13px;color:var(--c-muted)">Para alterar estes dados, fale com a secretaria.</p></div></div>`;
    },
    carteira() {
      const p = D.perfil, ok = p.situacao === 'adimplente';
      return `<div class="grid2" style="align-items:center"><div class="idcard" id="idcard">
          <div style="display:flex;justify-content:space-between;align-items:flex-start"><img src="${IMG}amotur-logo-header.png" alt="AMOTUR"><span class="status ${ok ? 'st-ok' : 'st-err'}" style="background:rgba(250,248,244,.12);color:${ok ? '#8fe0b3' : '#f39a8a'}">${ok ? 'Ativo' : 'Irregular'}</span></div>
          <div><div style="font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:rgba(250,248,244,.6)">Associado</div><div class="nm">${esc(p.nomeFantasia)}</div></div>
          <div class="row"><div>Matrícula<b>${esc(p.id)}</b></div><div>Desde<b>${dt(p.associadoDesde, { month: '2-digit', year: 'numeric' })}</b></div><div>Validade<b>${dt(p.validadeCarteira, { month: '2-digit', year: 'numeric' })}</b></div></div>
        </div>
        <div class="card"><h3>Carteirinha digital</h3><p style="color:var(--c-muted);font-size:14px">Apresente para comprovar sua associação em eventos, parceiros e junto ao poder público. A validade acompanha sua situação no sistema de gestão.</p>
          <button class="btn btn-line btn-sm" id="imprimir">Imprimir / salvar PDF</button></div></div>`;
    },
  };

  const bind = {
    geral() { document.querySelector('[data-go]')?.addEventListener('click', (e) => { e.preventDefault(); aba = 'eventos'; render(); }); },
    financeiro() {
      document.querySelectorAll('[data-pix]').forEach((b) => b.addEventListener('click', () =>
        navigator.clipboard.writeText($('pix-' + b.dataset.pix).textContent).then(() => toast('Código PIX copiado'))));
    },
    dados() {
      $('f-dados').addEventListener('submit', async (e) => {
        e.preventDefault(); $('dados-ok').classList.add('hidden'); $('dados-err').classList.add('hidden');
        const body = Object.fromEntries(new FormData(e.target));
        try { D.perfil = await api('/api/associado/perfil', { method: 'PUT', body }); cabecalho(); $('dados-ok').classList.remove('hidden'); }
        catch (err) { $('dados-err').textContent = err.message; $('dados-err').classList.remove('hidden'); }
      });
    },
    carteira() {
      $('imprimir').addEventListener('click', () => print());
      const lg = document.querySelector('#idcard img');
      lg.addEventListener('error', () => { const s = document.createElement('b'); s.textContent = 'AMOTUR'; s.style.cssText = 'font:300 22px var(--f-head);letter-spacing:.08em'; lg.replaceWith(s); }, { once: true });
    },
  };

  // Inscrição/cancelamento em eventos (delegação única)
  $('painel').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-inscrever],[data-cancelar]'); if (!b) return;
    const id = b.dataset.inscrever || b.dataset.cancelar, ins = !!b.dataset.inscrever;
    b.disabled = true;
    try {
      await api(`/api/associado/eventos/${encodeURIComponent(id)}/inscricao`, { method: ins ? 'POST' : 'DELETE' });
      D = await api('/api/associado/painel'); render(); toast(ins ? 'Inscrição confirmada' : 'Inscrição cancelada');
    } catch (err) { toast(err.message); b.disabled = false; if (err.status === 401) iniciar(); }
  });

  iniciar();
})();
