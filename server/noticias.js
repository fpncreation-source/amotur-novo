// Notícias — persistidas via ./store (arquivo local ou Vercel Blob).
const crypto = require('crypto');
const { lerJSON, gravarJSON } = require('./store');

const load = async () => (await lerJSON('noticias')) || [];
const save = (d) => gravarJSON('noticias', d);

const slugify = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

const CAMPOS = ['titulo', 'resumo', 'conteudo', 'categoria', 'autor', 'data', 'imagem', 'destaque', 'publicado'];
function limpar(input) {
  const o = {};
  for (const k of CAMPOS) if (input[k] !== undefined) o[k] = input[k];
  if (o.destaque !== undefined) o.destaque = o.destaque === true || o.destaque === 'true' || o.destaque === 'on';
  if (o.publicado !== undefined) o.publicado = o.publicado === true || o.publicado === 'true' || o.publicado === 'on';
  for (const k of ['titulo', 'resumo', 'categoria', 'autor', 'imagem']) if (o[k] !== undefined) o[k] = String(o[k]).trim().slice(0, 500);
  if (o.data !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(o.data)) delete o.data;
  if (o.conteudo !== undefined) o.conteudo = String(o.conteudo).slice(0, 50000);
  return o;
}

function slugUnico(base, lista, ignorarId) {
  let slug = slugify(base) || 'noticia', n = 2;
  while (lista.some((x) => x.slug === slug && x.id !== ignorarId)) slug = `${slugify(base)}-${n++}`;
  return slug;
}
const hoje = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Fortaleza' });

module.exports = {
  async listar({ incluirRascunhos = false, categoria, busca, pagina = 1, porPagina = 9 } = {}) {
    let l = (await load()).filter((n) => incluirRascunhos || n.publicado);
    if (categoria) l = l.filter((n) => n.categoria === categoria);
    if (busca) {
      const q = busca.toLowerCase();
      l = l.filter((n) => (n.titulo + ' ' + n.resumo + ' ' + n.conteudo).toLowerCase().includes(q));
    }
    l.sort((a, b) => (b.data || '').localeCompare(a.data || ''));
    const total = l.length;
    const itens = l.slice((pagina - 1) * porPagina, pagina * porPagina).map(({ conteudo, ...resto }) => resto);
    return { itens, total, pagina, paginas: Math.max(1, Math.ceil(total / porPagina)) };
  },
  async categorias() {
    return [...new Set((await load()).filter((n) => n.publicado).map((n) => n.categoria).filter(Boolean))].sort();
  },
  async porSlug(slug, incluirRascunhos = false) {
    const n = (await load()).find((x) => x.slug === slug || x.id === slug);
    return n && (n.publicado || incluirRascunhos) ? n : null;
  },
  async criar(input) {
    const l = await load();
    const d = limpar(input);
    if (!d.titulo) throw Object.assign(new Error('Informe o título'), { status: 400 });
    const n = {
      id: crypto.randomUUID(), slug: slugUnico(d.titulo, l),
      titulo: '', resumo: '', conteudo: '', categoria: 'Institucional', autor: 'AMOTUR',
      data: hoje(), imagem: '', destaque: false, publicado: true, ...d, criadoEm: new Date().toISOString(),
    };
    l.push(n); await save(l); return n;
  },
  async atualizar(id, input) {
    const l = await load();
    const n = l.find((x) => x.id === id);
    if (!n) return null;
    const d = limpar(input);
    Object.assign(n, d, { atualizadoEm: new Date().toISOString() });
    if (d.titulo) n.slug = slugUnico(d.titulo, l, id);
    await save(l); return n;
  },
  async remover(id) {
    const l = await load();
    const i = l.findIndex((x) => x.id === id);
    if (i === -1) return false;
    l.splice(i, 1); await save(l); return true;
  },
};
