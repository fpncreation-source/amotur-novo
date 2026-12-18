const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const multer = require('multer');

const auth = require('./auth');
const noticias = require('./noticias');
const store = require('./store');

// ─── Adaptador do sistema de gestão ──────────────────────────
const nomeAdapter = (process.env.GESTAO_ADAPTER || 'demo').replace(/[^a-z0-9_-]/gi, '');
const gestao = require(`./adapters/${nomeAdapter}`);

const app = express();
const PUBLIC = path.join(__dirname, '..', 'public');

app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      styleSrc: ["'self'", 'https://fonts.googleapis.com', "'unsafe-inline'"],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'"],
    },
  },
}));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Proteção CSRF simples: requisições que alteram dados precisam vir do próprio site
app.use('/api', (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('X-Requested-With') !== 'amotur') return res.status(403).json({ erro: 'Requisição recusada' });
  next();
});

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const limiteLogin = rateLimit({ windowMs: 15 * 60e3, limit: 10, standardHeaders: true, legacyHeaders: false,
  message: { erro: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' } });

// ─── Notícias (público) ──────────────────────────────────────
app.get('/api/noticias', wrap(async (req, res) => {
  res.json(await noticias.listar({
    categoria: req.query.categoria || undefined,
    busca: req.query.q || undefined,
    pagina: Math.max(1, parseInt(req.query.pagina) || 1),
    porPagina: Math.min(24, Math.max(1, parseInt(req.query.porPagina) || 9)),
  }));
}));
app.get('/api/noticias/categorias', wrap(async (req, res) => res.json(await noticias.categorias())));
app.get('/api/noticias/:slug', wrap(async (req, res) => {
  const n = await noticias.porSlug(req.params.slug);
  n ? res.json(n) : res.status(404).json({ erro: 'Notícia não encontrada' });
}));

// ─── Diretório público de associados ─────────────────────────
let cacheDiretorio = { em: 0, dados: null };
app.get('/api/associados', wrap(async (req, res) => {
  if (!cacheDiretorio.dados || Date.now() - cacheDiretorio.em > 10 * 60e3) {
    cacheDiretorio = { em: Date.now(), dados: await gestao.listarDiretorio() };
  }
  res.json(cacheDiretorio.dados);
}));

// ─── Área do associado ───────────────────────────────────────
app.post('/api/associado/login', limiteLogin, wrap(async (req, res) => {
  const { login, senha } = req.body || {};
  if (!login || !senha) return res.status(400).json({ erro: 'Informe e-mail/CNPJ e senha.' });
  const u = await gestao.autenticar(login, senha);
  if (!u) return res.status(401).json({ erro: 'E-mail/CNPJ ou senha incorretos.' });
  res.cookie('amotur_sessao', auth.createToken({ role: 'associado', id: u.id, nome: u.nome }), auth.cookieOptions());
  res.json({ ok: true, nome: u.nome });
}));
app.post('/api/associado/logout', (req, res) => {
  res.clearCookie('amotur_sessao', { path: '/' });
  res.json({ ok: true });
});

const assoc = express.Router();
assoc.use(auth.requireRole('associado'));
assoc.get('/painel', wrap(async (req, res) => {
  const id = req.sessao.id;
  const [perfil, financeiro, documentos, comunicados, eventos] = await Promise.all([
    gestao.obterPerfil(id), gestao.listarFinanceiro(id), gestao.listarDocumentos(id),
    gestao.listarComunicados(id), gestao.listarEventos(id),
  ]);
  if (!perfil) return res.status(404).json({ erro: 'Cadastro não encontrado no sistema de gestão.' });
  res.json({ perfil, financeiro, documentos, comunicados, eventos });
}));
assoc.put('/perfil', wrap(async (req, res) => {
  const permitido = ['responsavel', 'email', 'telefone', 'site', 'instagram'];
  const dados = {};
  for (const k of permitido) if (typeof req.body[k] === 'string') dados[k] = req.body[k].trim().slice(0, 200);
  if (dados.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) return res.status(400).json({ erro: 'E-mail inválido.' });
  res.json(await gestao.atualizarPerfil(req.sessao.id, dados));
}));
assoc.post('/eventos/:id/inscricao', wrap(async (req, res) => res.json(await gestao.alterarInscricao(req.sessao.id, req.params.id, true))));
assoc.delete('/eventos/:id/inscricao', wrap(async (req, res) => res.json(await gestao.alterarInscricao(req.sessao.id, req.params.id, false))));
app.use('/api/associado', assoc);

// ─── Painel editorial (notícias) ─────────────────────────────
app.post('/api/admin/login', limiteLogin, (req, res) => {
  const { usuario, senha } = req.body || {};
  const userOk = usuario && process.env.ADMIN_USER &&
    usuario.length === process.env.ADMIN_USER.length &&
    crypto.timingSafeEqual(Buffer.from(usuario), Buffer.from(process.env.ADMIN_USER));
  if (!userOk || !auth.verifyPassword(senha, process.env.ADMIN_PASSWORD_HASH)) {
    return res.status(401).json({ erro: 'Usuário ou senha incorretos.' });
  }
  res.cookie('amotur_admin', auth.createToken({ role: 'admin', usuario }), auth.cookieOptions());
  res.json({ ok: true });
});
app.post('/api/admin/logout', (req, res) => { res.clearCookie('amotur_admin', { path: '/' }); res.json({ ok: true }); });

const admin = express.Router();
admin.use(auth.requireRole('admin'));
admin.get('/noticias', wrap(async (req, res) => res.json(await noticias.listar({ incluirRascunhos: true, porPagina: 500 }))));
admin.get('/noticias/:id', wrap(async (req, res) => {
  const n = await noticias.porSlug(req.params.id, true);
  n ? res.json(n) : res.status(404).json({ erro: 'Não encontrada' });
}));
admin.post('/noticias', wrap(async (req, res) => res.status(201).json(await noticias.criar(req.body))));
admin.put('/noticias/:id', wrap(async (req, res) => {
  const n = await noticias.atualizar(req.params.id, req.body);
  n ? res.json(n) : res.status(404).json({ erro: 'Não encontrada' });
}));
admin.delete('/noticias/:id', wrap(async (req, res) => res.json({ ok: await noticias.remover(req.params.id) })));

const TIPOS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, !!TIPOS[file.mimetype]),
});
admin.post('/upload', upload.single('imagem'), wrap(async (req, res) => {
  if (!req.file) return res.status(400).json({ erro: 'Envie uma imagem JPG, PNG ou WEBP de até 4 MB.' });
  const nome = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${TIPOS[req.file.mimetype]}`;
  res.json({ url: await store.salvarImagem(req.file.buffer, nome, req.file.mimetype) });
}));
app.use('/api/admin', admin);

// ─── Páginas ─────────────────────────────────────────────────
app.get('/noticias/:slug', (req, res) => res.sendFile(path.join(PUBLIC, 'noticia.html')));
app.use(express.static(PUBLIC, { extensions: ['html'], maxAge: '1h' }));
app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada' }));
app.use((req, res) => res.status(404).sendFile(path.join(PUBLIC, '404.html')));

// Erros
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ erro: status >= 500 && !err.status ? 'Erro interno. Tente novamente.' : err.message });
});

module.exports = app;
