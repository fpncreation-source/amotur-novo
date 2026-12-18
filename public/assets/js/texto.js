// Formatação simples e segura do corpo das notícias (o texto é sempre escapado antes).
//   Parágrafos: linha em branco      ## Subtítulo      - item de lista
//   **negrito**   *itálico*   [texto do link](https://endereco)
window.AMOTUR.formatar = (txt) => {
  const { esc, safeUrl } = window.AMOTUR;
  const inline = (s) => esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => {
      const href = safeUrl(u.replace(/&amp;/g, '&'));
      return href ? `<a href="${esc(href)}" target="_blank" rel="noopener">${t}</a>` : t;
    });
  return String(txt || '').replace(/\r/g, '').split(/\n{2,}/).map((bloco) => {
    const b = bloco.trim(); if (!b) return '';
    if (b.startsWith('## ')) return `<h2>${inline(b.slice(3))}</h2>`;
    const linhas = b.split('\n');
    if (linhas.every((l) => /^[-•]\s/.test(l))) return `<ul>${linhas.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
    return `<p>${linhas.map(inline).join('<br>')}</p>`;
  }).join('');
};
