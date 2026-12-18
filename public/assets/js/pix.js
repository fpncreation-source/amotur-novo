// Pix copia e cola (BR Code estático, padrão Banco Central) — mesma regra do sistema de gestão.
window.AMOTUR.pix = (() => {
  const digits = (s) => String(s || '').replace(/\D/g, '');
  const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 .\-]/g, '').toUpperCase();
  const emv = (id, v) => id + String(v.length).padStart(2, '0') + v;
  function crc16(s) {
    let c = 0xFFFF;
    for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) : (c << 1); c &= 0xFFFF; }
    return c.toString(16).toUpperCase().padStart(4, '0');
  }
  function chave(c) {
    let k = String(c.pix_chave || '').trim(); const t = c.pix_tipo || 'aleatoria';
    if (t === 'cpf' || t === 'cnpj') k = digits(k);
    else if (t === 'telefone') { k = digits(k); if (!k.startsWith('55')) k = '55' + k; k = '+' + k; }
    else if (t === 'email') k = k.toLowerCase();
    return k;
  }
  return function brCode(c, valor, txid, desc) {
    const ch = chave(c); if (!ch) return '';
    let mai = emv('00', 'br.gov.bcb.pix') + emv('01', ch);
    if (desc) { const d = semAcento(desc).slice(0, Math.max(0, 72 - mai.length)); if (d) mai += emv('02', d); }
    let p = emv('00', '01') + emv('26', mai) + emv('52', '0000') + emv('53', '986');
    if (valor > 0) p += emv('54', (Math.round(valor * 100) / 100).toFixed(2));
    p += emv('58', 'BR') + emv('59', semAcento(c.pix_nome || c.nome || 'AMOTUR').slice(0, 25) || 'AMOTUR') + emv('60', semAcento(c.pix_cidade || c.cidade || 'AMONTADA').slice(0, 15) || 'AMONTADA');
    p += emv('62', emv('05', String(txid || '***').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***')); p += '6304';
    return p + crc16(p);
  };
})();
