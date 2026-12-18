// Armazenamento persistente.
// • Na Vercel (BLOB_READ_WRITE_TOKEN definido): usa Vercel Blob — o disco das funções é somente leitura.
// • Em servidor próprio (VPS, Hostinger etc.): grava em arquivos locais.
const fs = require('fs');
const path = require('path');

const DATA = path.join(__dirname, 'data');
const UPLOADS = path.join(__dirname, '..', 'public', 'uploads');
const usaBlob = !!process.env.BLOB_READ_WRITE_TOKEN;
const memoria = new Map(); // cache por instância (evita ler dado antigo logo após gravar)
const semArmazenamento = () => Object.assign(new Error(
  'Armazenamento não configurado: conecte um Blob store ao projeto na Vercel (Storage → Blob) e publique novamente.'), { status: 503 });

async function lerJSON(nome) {
  if (memoria.has(nome)) return structuredClone(memoria.get(nome));
  let dados;
  if (usaBlob) {
    const { list } = require('@vercel/blob');
    const { blobs } = await list({ prefix: `data/${nome}.json`, limit: 1 });
    if (blobs[0]) {
      const r = await fetch(`${blobs[0].url}?v=${Date.now()}`, { cache: 'no-store' });
      if (r.ok) dados = await r.json();
    }
  }
  if (dados === undefined) {
    const arq = path.join(DATA, `${nome}.json`); // em blob vazio, usa o arquivo do projeto como semente
    dados = fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq, 'utf8')) : null;
  }
  memoria.set(nome, dados);
  return structuredClone(dados);
}

async function gravarJSON(nome, dados) {
  if (process.env.VERCEL && !usaBlob) throw semArmazenamento();
  const json = JSON.stringify(dados, null, 2);
  if (usaBlob) {
    const { put } = require('@vercel/blob');
    await put(`data/${nome}.json`, json, {
      access: 'public', addRandomSuffix: false, allowOverwrite: true,
      contentType: 'application/json', cacheControlMaxAge: 60,
    });
  } else {
    const arq = path.join(DATA, `${nome}.json`);
    fs.writeFileSync(arq + '.tmp', json);
    fs.renameSync(arq + '.tmp', arq);
  }
  memoria.set(nome, structuredClone(dados));
}

async function salvarImagem(buffer, nomeArquivo, contentType) {
  if (process.env.VERCEL && !usaBlob) throw semArmazenamento();
  if (usaBlob) {
    const { put } = require('@vercel/blob');
    const b = await put(`uploads/${nomeArquivo}`, buffer, { access: 'public', contentType, addRandomSuffix: false });
    return b.url;
  }
  fs.mkdirSync(UPLOADS, { recursive: true });
  fs.writeFileSync(path.join(UPLOADS, nomeArquivo), buffer);
  return `/uploads/${nomeArquivo}`;
}

module.exports = { lerJSON, gravarJSON, salvarImagem, usaBlob };
