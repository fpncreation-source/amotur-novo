# Site AMOTUR — área do associado + notícias

Site da Associação de Turismo de Amontada no mesmo padrão visual de amo.tur.br
(paleta navy/areia, tipografia Outfit + DM Sans), com:

- **Página inicial**: hero, associados (carrossel alimentado pelo sistema de gestão), valores, objetivos estratégicos, últimas notícias e chamada "Associe-se".
- **Notícias** (`/noticias`): listagem com filtro por categoria, busca e paginação; página de cada notícia (`/noticias/<slug>`) com compartilhamento.
- **Associados** (`/associados`): diretório público, puxado do sistema de gestão.
- **Área do associado** (`/area-do-associado`): login e painel com situação cadastral, mensalidades (PIX copia-e-cola e boleto), eventos com inscrição, documentos, atualização de dados de contato e carteirinha digital imprimível.
- **Painel editorial** (`/admin`): criar, editar, publicar/despublicar, destacar e excluir notícias, com envio de imagem de capa.

## Rodar

Requer Node.js 18+.

```bash
npm install
cp .env.example .env              # ajuste os valores
npm run hash-senha -- "senha-forte-do-editor"   # cole o resultado em ADMIN_PASSWORD_HASH
npm start                          # http://localhost:3000
```

Modo demonstração (`GESTAO_ADAPTER=demo`): entre na área do associado com
`demo@amotur.com.br` / `amotur2026`. Os dados são fictícios (`server/data/demo-gestao.json`).

## Integração com o sistema de gestão de associações

Toda a comunicação passa por um **adaptador** em `server/adapters/`. O contrato
(métodos e formatos) está em `server/adapters/contrato.md`.

1. Se o sistema tiver API REST, use `GESTAO_ADAPTER=rest`, preencha `GESTAO_API_URL`
   e `GESTAO_API_TOKEN`, e ajuste os blocos `MAPEAR` de `rest.js` para as rotas e
   campos reais do sistema.
2. Para outro tipo de sistema (banco de dados, planilha, SOAP…), crie
   `server/adapters/<nome>.js` com os mesmos métodos e use `GESTAO_ADAPTER=<nome>`.

O token do sistema de gestão fica apenas no servidor; o navegador do associado nunca o recebe.

## Imagens

Por padrão o site usa as imagens do site atual (`https://amo.tur.br/img/`: logos, foto
do hero, parceiros). Ao migrar, copie essa pasta para `public/img/` e, em
`public/assets/js/layout.js`, troque o endereço de `IMG` por `'/img/'`.

## Segurança incluída

Sessão assinada em cookie httpOnly, senhas com scrypt, limite de tentativas de login,
proteção CSRF por cabeçalho, cabeçalhos de segurança (helmet/CSP), escape de todo
conteúdo dinâmico e upload restrito a imagens de até 5 MB.
Em produção use HTTPS e `COOKIE_SECURE=true`.

## Publicação na Vercel

O projeto já vem configurado (`vercel.json` + `api/index.js`): as páginas são servidas
como arquivos estáticos e a API roda como função serverless. Como o disco da Vercel é
somente leitura, notícias, imagens enviadas e dados de demonstração ficam no **Vercel Blob**
(variável `BLOB_READ_WRITE_TOKEN`, criada ao conectar um Blob store ao projeto).
Variáveis necessárias no projeto: `SESSION_SECRET`, `COOKIE_SECURE=true`, `GESTAO_ADAPTER`,
`ADMIN_USER`, `ADMIN_PASSWORD_HASH` (e `GESTAO_API_URL`/`GESTAO_API_TOKEN` para o adaptador `rest`).

## Hospedagem própria

Qualquer serviço com Node.js (VPS, Hostinger Node.js, Render, Railway etc.).
Sem Blob, notícias e uploads ficam em `server/data/noticias.json` e `public/uploads/` — inclua
ambos no backup.

## Estrutura

```
server/
  index.js            rotas da API e das páginas
  auth.js             sessão e senhas
  noticias.js         armazenamento das notícias
  adapters/           demo.js · rest.js · contrato.md
  data/               noticias.json · demo-gestao.json
public/
  index.html  noticias.html  noticia.html  associados.html
  area-do-associado.html  admin.html  404.html
  assets/css/style.css   assets/js/*.js
```
