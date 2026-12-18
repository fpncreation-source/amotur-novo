# Site AMOTUR (amotur-novo)

Site público da Associação de Turismo de Amontada, no padrão visual de amo.tur.br,
**integrado ao sistema de gestão (amoturapp — app.amo.tur.br, repositório `Amotur-gestao`)**.
É um site estático: não tem servidor próprio nem banco próprio — lê tudo do mesmo Supabase do sistema.

| No site | Vem de (no sistema de gestão) |
|---|---|
| Diretório de associados e carrossel da página inicial | **Associados** — ativos, com nome fantasia e "Exibir no site" marcado (logo opcional) |
| Notícias (página inicial, `/noticias`, `/noticias/<slug>`) | **Notícias** — criadas, editadas e publicadas pela diretoria/secretaria |
| Contatos (rodapé, seção Contato, Instagram do topo) | **Configurações → Contatos exibidos no site** |
| Nº de associados ativos | contagem de CPFs/CNPJs ativos |
| "Associe-se" | página pública de filiação do sistema (`app.amo.tur.br/filiacao`) |
| Área do associado | mesmo login (CPF/CNPJ + senha): situação, mensalidades com Pix/boleto, agenda de ações, dados, carteirinha |

## Segurança
O site usa a chave **pública** do Supabase. O que um visitante pode ler é definido pelas regras do banco:
- `noticias`: só as publicadas;
- `site_associados()`: só nome fantasia, segmento, localidade, site, Instagram e logo de associados ativos;
- `site_config()`: só os contatos públicos.

Na área do associado valem as mesmas regras do sistema: cada associado vê apenas os próprios dados.
O banco é alterado pelos scripts em `Amotur-gestao/sql/`.

## Publicação
Vercel, projeto `amotur-novo`, sem build (pasta `public/`). Para testar localmente: `npm run dev`.

## Estrutura
```
public/
  index.html  noticias.html  noticia.html  associados.html  area-do-associado.html  404.html
  assets/css/style.css
  assets/js/  layout.js (conexão, cabeçalho, rodapé)  home.js  noticias.js  noticia.js
              associados.js  associado.js  pix.js  texto.js
  vendor/supabase-2.45.4.js
```
