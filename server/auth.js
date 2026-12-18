// Sessão assinada (HMAC-SHA256) em cookie httpOnly — sem dependências externas.
const crypto = require('crypto');

const SECRET = process.env.SESSION_SECRET || (process.env.VERCEL || process.env.NODE_ENV === 'production' ? null : 'dev-secret');
const semSegredo = () => Object.assign(new Error('Login indisponível: defina a variável SESSION_SECRET no servidor.'), { status: 503 });
const HOURS = Number(process.env.SESSION_HOURS || 8);

const b64 = (s) => Buffer.from(s).toString('base64url');
const sign = (data) => { if (!SECRET) throw semSegredo(); return crypto.createHmac('sha256', SECRET).update(data).digest('base64url'); };

function createToken(payload) {
  const body = b64(JSON.stringify({ ...payload, exp: Date.now() + HOURS * 3600e3 }));
  return `${body}.${sign(body)}`;
}

function readToken(token) {
  if (!token || !token.includes('.') || !SECRET) return null;
  const [body, sig] = token.split('.');
  const expected = sign(body);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString());
    return data.exp > Date.now() ? data : null;
  } catch { return null; }
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    maxAge: HOURS * 3600e3,
    path: '/',
  };
}

// Senhas: scrypt  →  formato "scrypt$salt$hash"
function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}
function verifyPassword(plain, stored) {
  if (!stored || !stored.startsWith('scrypt$')) return false;
  const [, salt, hash] = stored.split('$');
  const test = crypto.scryptSync(String(plain), salt, 64);
  const ref = Buffer.from(hash, 'hex');
  return ref.length === test.length && crypto.timingSafeEqual(ref, test);
}

function requireRole(role) {
  return (req, res, next) => {
    const s = readToken(req.cookies[role === 'admin' ? 'amotur_admin' : 'amotur_sessao']);
    if (!s || s.role !== role) return res.status(401).json({ erro: 'Sessão expirada. Entre novamente.' });
    req.sessao = s;
    next();
  };
}

module.exports = { createToken, readToken, cookieOptions, hashPassword, verifyPassword, requireRole };
