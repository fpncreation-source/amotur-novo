// Adaptador de DEMONSTRAÇÃO — lê/grava server/data/demo-gestao.json.
// Implementa o mesmo contrato do adaptador REST (veja ./contrato.md).
const { verifyPassword } = require('../auth');
const { lerJSON, gravarJSON } = require('../store');

const load = () => lerJSON('demo-gestao');
const save = (d) => gravarJSON('demo-gestao', d);
const semSenha = ({ senhaHash, login, ...rest }) => rest;

module.exports = {
  nome: 'demo',

  async autenticar(login, senha) {
    const a = (await load()).associados.find((x) => x.login.toLowerCase() === String(login).toLowerCase().trim());
    if (!a || !verifyPassword(senha, a.senhaHash)) return null;
    return { id: a.id, nome: a.nomeFantasia };
  },

  async obterPerfil(id) {
    const a = (await load()).associados.find((x) => x.id === id);
    return a ? semSenha(a) : null;
  },

  async atualizarPerfil(id, dados) {
    const d = await load();
    const a = d.associados.find((x) => x.id === id);
    if (!a) return null;
    Object.assign(a, dados);
    await save(d);
    return semSenha(a);
  },

  async listarFinanceiro(id) {
    return (await load()).mensalidades[id] || [];
  },

  async listarDocumentos() {
    return (await load()).documentos;
  },

  async listarComunicados() {
    return (await load()).comunicados;
  },

  async listarEventos(id) {
    return (await load()).eventos.map(({ inscritos, ...e }) => ({
      ...e, vagasRestantes: e.vagas - inscritos.length, inscrito: inscritos.includes(id),
    }));
  },

  async alterarInscricao(id, eventoId, inscrever) {
    const d = await load();
    const e = d.eventos.find((x) => x.id === eventoId);
    if (!e) throw Object.assign(new Error('Evento não encontrado'), { status: 404 });
    const i = e.inscritos.indexOf(id);
    if (inscrever && i === -1) {
      if (e.inscritos.length >= e.vagas) throw Object.assign(new Error('Vagas esgotadas'), { status: 409 });
      e.inscritos.push(id);
    }
    if (!inscrever && i !== -1) e.inscritos.splice(i, 1);
    await save(d);
    return { ok: true };
  },

  async listarDiretorio() {
    return (await load()).diretorio;
  },
};
