// Área do associado — usa o mesmo login e as mesmas regras de acesso do sistema de gestão (amoturapp).
(() => {
  const { sb, APP_URL, IMG, esc, safeUrl, digits, dt, brl, toast, pix } = window.AMOTUR;
  const $ = (id) => document.getElementById(id);
  const DOMINIO = 'associados.amotur.app'; // mesmo padrão de login do sistema de gestão
  $('auth-side').style.backgroundImage = `url('${IMG}bg-hero.png')`;
  $('abrir-app').href = APP_URL;

  const hoje = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // Fortaleza
  const fmtDoc = (s) => { const d = digits(s); if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4'); if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5'); return s || ''; };
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const fmtComp = (c) => (c ? `${MESES[Number(c.slice(5, 7)) - 1]}/${c.slice(0, 4)}` : '—');
  const nomeA = (a) => (a ? a.fantasia || a.nome : '');

  const AS = { ativo: ['st-ok', 'Ativo'], pendente: ['st-warn', 'Pendente'], suspenso: ['st-err', 'Suspenso'], desligado: ['st-err', 'Desligado'] };
  const MS = { paga: ['st-ok', 'Paga'], aberta: ['st-warn', 'Em aberto'], atrasada: ['st-err', 'Atrasada'], cancelada: ['st-err', 'Cancelada'] };
  const pill = ([c, t]) => `<span class="status ${c}">${esc(t)}</span>`;
  const mensStatus = (m) => (m.status === 'paga' ? 'paga' : m.status === 'cancelada' ? 'cancelada' : m.vencimento && m.vencimento < hoje() ? 'atrasada' : 'aberta');

  let D = null, aba = location.hash.slice(1) || 'geral';
  const mostrar = (v) => ['v-login', 'v-senha', 'v-painel'].forEach((id) => $(id).classList.toggle('hidden', id !== v));
  const erro = (el, m) => { $(el).textContent = m; $(el).classList.remove('hidden'); };
  const traduz = (m = '') => /Invalid login credentials/i.test(m) ? 'CPF/CNPJ ou senha incorretos.'
    : /Failed to fetch|NetworkError/i.test(m) ? 'Sem conexão com a internet.'
    : /Password should be/i.test(m) ? 'A senha deve ter pelo menos 8 caracteres.'
    : /same.*password|different from the old/i.test(m) ? 'A nova senha precisa ser diferente da atual.' : m;

  // ── fluxo de acesso ──
  async function iniciar() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return mostrar('v-login');
    const u = session.user;
    const { data: me, error } = await sb.from('associados').select('*').eq('user_id', u.id).maybeSingle();
    if (error || !me || me.status === 'desligado') {
      await sb.auth.signOut(); mostrar('v-login');
      return erro('login-err', 'Seu acesso não está ativo. Procure a secretaria.');
    }
    if (u.user_metadata && u.user_metadata.trocar_senha) return mostrar('v-senha');
    await carregar(me);
  }

  async function carregar(me) {
    mostrar('v-painel');
    const [regsR, cfgR, plR, acR] = await Promise.all([
      sb.from('associados').select('*').eq('documento', me.documento),
      sb.from('config').select('nome,cidade,pix_tipo,pix_chave,pix_nome,pix_cidade').eq('id', 1).maybeSingle(),
      sb.from('planos').select('id,nome,valor'),
      sb.rpc('acoes_visiveis'),
    ]);
    const regs = (regsR.data && regsR.data.length ? regsR.data : [me]).sort((a, b) => (b.principal !== false) - (a.principal !== false));
    const { data: mens } = await sb.from('mensalidades').select('*').in('associado_id', regs.map((r) => r.id))
      .order('competencia', { ascending: false }).limit(48);
    D = { me, regs, mens: mens || [], config: cfgR.data || {}, planos: plR.data || [], acoes: (acR.data || []).filter((a) => !a.arquivado_em) };
    cabecalho(); render();
  }

  $('f-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('login-err').classList.add('hidden');
    const doc = digits($('login').value);
    if (doc.length !== 11 && doc.length !== 14) return erro('login-err', 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos).');
    const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'Entrando…';
    const { error } = await sb.auth.signInWithPassword({ email: `${doc}@${DOMINIO}`, password: $('senha').value });
    btn.disabled = false; btn.textContent = 'Acessar minha área';
    if (error) return erro('login-err', traduz(error.message));
    $('senha').value = ''; iniciar();
  });
  $('login').addEventListener('blur', (e) => { e.target.value = fmtDoc(e.target.value); });

  $('f-senha').addEventListener('submit', async (e) => {
    e.preventDefault(); $('senha-err').classList.add('hidden');
    if ($('s1').value !== $('s2').value) return erro('senha-err', 'As senhas não conferem.');
    const { error } = await sb.auth.updateUser({ password: $('s1').value, data: { trocar_senha: false } });
    if (error) return erro('senha-err', traduz(error.message));
    toast('Senha criada.'); iniciar();
  });

  const sair = async () => { await sb.auth.signOut(); D = null; history.replaceState(null, '', location.pathname); mostrar('v-login'); };
  $('sair').addEventListener('click', sair);
  $('sair-senha').addEventListener('click', (e) => { e.preventDefault(); sair(); });
  $('tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { aba = b.dataset.tab; history.replaceState(null, '', '#' + aba); render(); } });

  function cabecalho() {
    const p = D.me, varios = D.regs.length > 1;
    $('p-nome').textContent = nomeA(p);
    $('p-meta').textContent = [varios ? `${D.regs.length} atividades cadastradas` : p.segmento, (p.negocio || {}).localidade,
      p.adesao && 'Associado desde ' + dt(p.adesao, { month: 'long', year: 'numeric' })].filter(Boolean).join('  ·  ');
    const [c, t] = AS[p.status] || AS.pendente;
    $('p-status').className = 'status ' + c; $('p-status').textContent = t;
  }

  function render() {
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === aba));
    $('painel').innerHTML = (V[aba] || V.geral)();
  }

  // ── dados derivados ──
  const abertas = () => D.mens.filter((m) => ['aberta', 'atrasada'].includes(mensStatus(m))).sort((a, b) => (a.vencimento || '').localeCompare(b.vencimento || ''));
  const proximas = () => D.acoes.filter((a) => a.data && a.data >= hoje()).sort((a, b) => a.data.localeCompare(b.data));
  const regDe = (id) => D.regs.find((r) => r.id === id);
  const planoDe = (r) => D.planos.find((p) => p.id === r.plano_id);

  const acaoItem = (a) => {
    const d = new Date(a.data + 'T12:00:00');
    return `<li><div class="ev"><div class="ev-date"><b>${d.getDate()}</b><span>${dt(a.data, { month: 'short' })}</span></div>
      <div><div class="t">${esc(a.titulo)}</div><div class="s">${esc(a.tipo || '')}${a.local ? ' · ' + esc(a.local) : ''}${a.projeto_titulo ? ' · ' + esc(a.projeto_titulo) : ''}</div>
      ${a.descricao ? `<div class="s">${esc(a.descricao.slice(0, 180))}${a.descricao.length > 180 ? '…' : ''}</div>` : ''}</div></div>
      ${a.eu_participei ? '<span class="status st-ok">Você participa</span>' : ''}</li>`;
  };

  function pagamento(m) {
    const r = regDe(m.associado_id), desc = `Mensalidade ${fmtComp((m.competencia || '').slice(0, 7))}`;
    const codigo = m.asaas_pix || (!m.asaas_payment_id && D.config.pix_chave ? pix(D.config, Number(m.valor), m.txid, desc) : '');
    const atras = mensStatus(m) === 'atrasada';
    return `<div class="card" style="margin-bottom:20px;border-left:3px solid var(--c-${atras ? 'err' : 'warn'})">
      <h3>${esc(desc)} ${pill(MS[mensStatus(m)])}</h3>
      <p style="margin:0">${D.regs.length > 1 && r ? esc(nomeA(r)) + ' · ' : ''}Valor <b>${brl(m.valor)}</b> · vencimento <b>${dt(m.vencimento)}</b></p>
      ${codigo ? `<div class="pix" data-pix-code>${esc(codigo)}</div>` : ''}
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:${codigo ? 0 : 14}px">
        ${codigo ? `<button class="btn btn-primary btn-sm" data-copiar>Copiar Pix copia e cola</button>` : ''}
        ${safeUrl(m.asaas_link) ? `<a class="btn btn-line btn-sm" href="${esc(safeUrl(m.asaas_link))}" target="_blank" rel="noopener">Pagar com Pix, boleto ou cartão</a>` : ''}
        ${!codigo && !m.asaas_link ? '<span class="s" style="font-size:13px;color:var(--c-muted)">Forma de pagamento ainda não disponível. Fale com a tesouraria.</span>' : ''}
      </div></div>`;
  }

  const V = {
    geral() {
      const ab = abertas(), atras = ab.filter((m) => mensStatus(m) === 'atrasada'), prox = proximas();
      const tot = D.regs.filter((r) => r.status === 'ativo').reduce((s, r) => s + Number((planoDe(r) || {}).valor || 0), 0);
      return `<div class="grid3">
        <div class="card kpi"><div class="lbl">Situação</div><div class="val">${esc((AS[D.me.status] || AS.pendente)[1])}</div><div class="hint">${D.me.cargo ? esc(D.me.cargo) + ' · ' : ''}${tot ? brl(tot) + '/mês' : 'Sem plano definido'}</div></div>
        <div class="card kpi"><div class="lbl">Mensalidades</div><div class="val">${atras.length ? atras.length + ' em atraso' : ab.length ? brl(ab.reduce((s, m) => s + Number(m.valor || 0), 0)) : 'Em dia'}</div><div class="hint">${ab[0] ? 'Próximo vencimento ' + dt(ab[0].vencimento) : 'Nenhuma cobrança em aberto'}</div></div>
        <div class="card kpi"><div class="lbl">Próxima ação</div><div class="val" style="font-size:20px;line-height:1.3">${prox[0] ? esc(prox[0].titulo) : '—'}</div><div class="hint">${prox[0] ? dt(prox[0].data, { day: '2-digit', month: 'long' }) : 'Nenhuma ação agendada'}</div></div>
      </div>
      <div class="grid2" style="margin-top:20px">
        <div class="card"><h3>Agenda <a href="#agenda" data-go="agenda" style="color:var(--c-accent);font:600 11px var(--f-body);letter-spacing:.08em;text-transform:uppercase">ver tudo</a></h3>
          ${prox.length ? `<ul class="list">${prox.slice(0, 4).map(acaoItem).join('')}</ul>` : '<p class="empty">Nenhuma ação agendada.</p>'}</div>
        <div class="card"><h3>No sistema completo</h3>
          <p style="color:var(--c-muted);font-size:14px">Enquetes, documentos para assinar, reembolsos, projetos e tarefas ficam no sistema de gestão da AMOTUR — com o mesmo login.</p>
          <a class="btn btn-primary btn-sm" href="${APP_URL}" target="_blank" rel="noopener">Abrir sistema de gestão</a></div>
      </div>`;
    },
    financeiro() {
      return `${abertas().map(pagamento).join('')}
        <div class="card"><h3>Histórico de mensalidades</h3>${D.mens.length ? `
          <table class="tbl"><thead><tr><th>Competência</th>${D.regs.length > 1 ? '<th class="hide-sm">Atividade</th>' : ''}<th class="hide-sm">Vencimento</th><th class="hide-sm">Pagamento</th><th class="num">Valor</th><th>Situação</th></tr></thead><tbody>
          ${D.mens.map((m) => `<tr><td>${fmtComp((m.competencia || '').slice(0, 7))}</td>${D.regs.length > 1 ? `<td class="hide-sm">${esc(nomeA(regDe(m.associado_id)))}</td>` : ''}<td class="hide-sm">${dt(m.vencimento)}</td>
            <td class="hide-sm">${m.pago_em ? dt(m.pago_em) + (m.forma ? ' · ' + esc(m.forma) : '') : '—'}</td><td class="num">${brl(m.valor)}</td><td>${pill(MS[mensStatus(m)])}</td></tr>`).join('')}</tbody></table>
          <p style="font-size:13px;color:var(--c-muted);margin:14px 0 0">Depois de pagar, a tesouraria confirma o recebimento (pagamentos pelo link são confirmados automaticamente).</p>`
          : '<p class="empty">Nenhuma mensalidade lançada.</p>'}</div>`;
    },
    agenda() {
      const prox = proximas(), passadas = D.acoes.filter((a) => a.data && a.data < hoje() && a.eu_participei).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 12);
      return `<div class="card"><h3>Próximas ações</h3>${prox.length ? `<ul class="list">${prox.map(acaoItem).join('')}</ul>` : '<p class="empty">Nenhuma ação agendada.</p>'}</div>
        ${passadas.length ? `<div class="card" style="margin-top:20px"><h3>Ações com sua participação</h3><ul class="list">${passadas.map(acaoItem).join('')}</ul></div>` : ''}`;
    },
    dados() {
      const p = D.me, ro = (l, v) => v ? `<li><div><div class="s">${l}</div><div class="t">${esc(v)}</div></div></li>` : '';
      return `<div class="grid2"><div class="card"><h3>Cadastro</h3><ul class="list">
          ${ro(p.tipo === 'PJ' ? 'CNPJ' : 'CPF', fmtDoc(p.documento))}${ro('Razão social / nome', p.nome)}${ro('Nome fantasia', p.fantasia)}
          ${ro('Contato principal', p.contato_nome)}${ro('WhatsApp do contato', p.contato_telefone)}${ro('Telefone', p.telefone)}${ro('E-mail', p.email)}
          ${ro('Endereço', p.endereco)}${ro('Site', p.website)}${ro('Instagram', p.instagram)}${ro('CADASTUR', p.cadastur)}</ul>
          <p style="font-size:13px;color:var(--c-muted);margin:14px 0 0">Para corrigir algum dado, fale com a secretaria.</p></div>
        <div class="card"><h3>${D.regs.length > 1 ? 'Minhas atividades' : 'Associação'}</h3><ul class="list">
          ${D.regs.map((r) => { const pl = planoDe(r); return `<li><div><div class="t">${esc(nomeA(r))}</div><div class="s">${esc(r.segmento || '')}${r.cnae_principal ? ' · ' + esc(r.cnae_principal) : ''}</div>
            <div class="s">Plano: ${pl ? `${esc(pl.nome)} (${brl(pl.valor)}/mês)` : '—'}</div></div>${pill(AS[r.status] || AS.pendente)}</li>`; }).join('')}
          ${ro('Associado desde', dt(p.adesao, { day: '2-digit', month: 'long', year: 'numeric' }))}</ul>
          <p style="font-size:13px;color:var(--c-muted);margin:14px 0 0">${D.me.exibir_site === false ? 'Sua empresa não aparece no diretório público do site.' : D.me.fantasia ? 'Sua empresa aparece no diretório público do site pelo nome fantasia.' : 'Sem nome fantasia cadastrado, sua empresa não aparece no diretório público.'}</p></div></div>`;
    },
    carteira() {
      const p = D.me, ok = p.status === 'ativo';
      return `<div class="grid2" style="align-items:center"><div class="idcard" id="idcard">
          <div style="display:flex;justify-content:space-between;align-items:flex-start"><img src="${IMG}amotur-logo-header.png" alt="AMOTUR" data-logo-card><span class="status" style="background:rgba(250,248,244,.12);color:${ok ? '#8fe0b3' : '#f39a8a'}">${ok ? 'Ativo' : esc((AS[p.status] || AS.pendente)[1])}</span></div>
          <div><div style="font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:rgba(250,248,244,.6)">Associado</div><div class="nm">${esc(nomeA(p))}</div></div>
          <div class="row"><div>${p.tipo === 'PJ' ? 'CNPJ' : 'CPF'}<b>${esc(fmtDoc(p.documento))}</b></div><div>Desde<b>${p.adesao ? dt(p.adesao, { month: '2-digit', year: 'numeric' }) : '—'}</b></div>${p.cargo ? `<div>Cargo<b>${esc(p.cargo)}</b></div>` : ''}</div>
        </div>
        <div class="card"><h3>Carteirinha digital</h3><p style="color:var(--c-muted);font-size:14px">Comprova sua associação em eventos, com parceiros e junto ao poder público. A situação mostrada é a do sistema de gestão no momento da consulta.</p>
          <button class="btn btn-line btn-sm" data-imprimir>Imprimir / salvar PDF</button></div></div>`;
    },
  };

  // Ações dos botões (delegação única)
  $('painel').addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); aba = go.dataset.go; history.replaceState(null, '', '#' + aba); render(); return; }
    const cp = e.target.closest('[data-copiar]');
    if (cp) { const code = cp.closest('.card').querySelector('[data-pix-code]').textContent; navigator.clipboard.writeText(code).then(() => toast('Código Pix copiado')); return; }
    if (e.target.closest('[data-imprimir]')) print();
  });
  $('painel').addEventListener('error', (e) => {
    if (e.target.matches && e.target.matches('img[data-logo-card]')) { const s = document.createElement('b'); s.textContent = 'AMOTUR'; s.style.cssText = 'font:300 22px var(--f-head);letter-spacing:.08em'; e.target.replaceWith(s); }
  }, true);

  sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT' && D) { D = null; mostrar('v-login'); } });
  iniciar().catch(() => mostrar('v-login'));
})();
