// Adaptador REST — conecta o site ao sistema de gestão de associações.
//
// Cada método chama um endpoint do sistema e converte a resposta para o
// formato que o site espera (veja ./contrato.md). Se o seu sistema usa
// rotas ou nomes de campos diferentes, ajuste apenas os blocos "MAPEAR"
// abaixo — o resto do site não precisa mudar.

const BASE = (process.env.GESTAO_API_URL || '').replace(/\/$/, '');
const TOKEN = process.env.GESTAO_API_TOKEN || '';
const TIMEOUT = Number(process.env.GESTAO_API_TIMEOUT_MS || 10000);

async function api(method, rota, body) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const res = await fetch(BASE + rota, {
      method,
      signal: ctrl.signal,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401 || res.status === 404) return null;
    if (!res.ok) {
      const msg = await res.text().catch(() => '');
      throw Object.assign(new Error(`Sistema de gestão respondeu ${res.status}: ${msg.slice(0, 200)}`), { status: 502 });
    }
    return res.status === 204 ? {} : res.json();
  } catch (e) {
    if (e.name === 'AbortError') throw Object.assign(new Error('Sistema de gestão não respondeu a tempo'), { status: 504 });
    throw e;
  } finally { clearTimeout(t); }
}

const enc = encodeURIComponent;

module.exports = {
  nome: 'rest',

  async autenticar(login, senha) {
    // MAPEAR: rota de login de associados do sistema de gestão
    const r = await api('POST', '/associados/autenticar', { login, senha });
    if (!r) return null;
    return { id: String(r.id ?? r.associado_id), nome: r.nome_fantasia ?? r.nome };
  },

  async obterPerfil(id) {
    const r = await api('GET', `/associados/${enc(id)}`);
    if (!r) return null;
    // MAPEAR: campos do sistema → campos do site
    return {
      id: String(r.id),
      razaoSocial: r.razao_social ?? r.razaoSocial,
      nomeFantasia: r.nome_fantasia ?? r.nomeFantasia,
      cnpj: r.cnpj ?? r.documento,
      categoria: r.categoria,
      localidade: r.localidade ?? r.cidade,
      responsavel: r.responsavel,
      email: r.email,
      telefone: r.telefone,
      site: r.site,
      instagram: r.instagram,
      situacao: r.situacao ?? (r.adimplente ? 'adimplente' : 'pendente'),
      associadoDesde: r.data_associacao ?? r.associadoDesde,
      validadeCarteira: r.validade_carteira ?? r.validadeCarteira,
      plano: r.plano ?? r.categoria_associacao,
    };
  },

  async atualizarPerfil(id, dados) {
    // MAPEAR: nomes dos campos aceitos pelo sistema para atualização
    await api('PATCH', `/associados/${enc(id)}`, {
      responsavel: dados.responsavel, email: dados.email, telefone: dados.telefone,
      site: dados.site, instagram: dados.instagram,
    });
    return this.obterPerfil(id);
  },

  async listarFinanceiro(id) {
    const r = (await api('GET', `/associados/${enc(id)}/mensalidades`)) || [];
    return (r.itens ?? r).map((m) => ({
      id: String(m.id),
      competencia: m.competencia,
      vencimento: m.vencimento ?? m.data_vencimento,
      valor: Number(m.valor),
      status: m.status, // 'aberto' | 'pago' | 'vencido'
      pagoEm: m.pago_em ?? m.data_pagamento,
      linkPagamento: m.link_pagamento ?? m.boleto_url,
      pix: m.pix_copia_cola ?? m.pix,
    }));
  },

  async listarDocumentos(id) {
    const r = (await api('GET', `/associados/${enc(id)}/documentos`)) || [];
    return (r.itens ?? r).map((d) => ({ id: String(d.id), titulo: d.titulo, tipo: d.tipo, data: d.data, url: d.url }));
  },

  async listarComunicados(id) {
    const r = (await api('GET', `/associados/${enc(id)}/comunicados`)) || [];
    return (r.itens ?? r).map((c) => ({ id: String(c.id), data: c.data, titulo: c.titulo, texto: c.texto ?? c.mensagem }));
  },

  async listarEventos(id) {
    const r = (await api('GET', `/eventos?associado=${enc(id)}`)) || [];
    return (r.itens ?? r).map((e) => ({
      id: String(e.id), titulo: e.titulo, data: e.data ?? e.inicio, local: e.local, tipo: e.tipo,
      vagas: e.vagas, vagasRestantes: e.vagas_restantes ?? e.vagasRestantes, inscrito: Boolean(e.inscrito),
    }));
  },

  async alterarInscricao(id, eventoId, inscrever) {
    await api(inscrever ? 'POST' : 'DELETE', `/eventos/${enc(eventoId)}/inscricoes${inscrever ? '' : '/' + enc(id)}`,
      inscrever ? { associado_id: id } : undefined);
    return { ok: true };
  },

  async listarDiretorio() {
    const r = (await api('GET', '/associados?situacao=ativo&publico=1')) || [];
    return (r.itens ?? r).map((a) => ({
      nome: a.nome_fantasia ?? a.nome, categoria: a.categoria, localidade: a.localidade ?? a.cidade,
      logo: a.logo_url, site: a.site, instagram: a.instagram,
    }));
  },
};
