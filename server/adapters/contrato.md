# Contrato do adaptador de gestão

O site nunca fala direto com o sistema de gestão: ele chama um **adaptador**.
Para integrar outro sistema, crie um arquivo nesta pasta (ex.: `meusistema.js`)
exportando os métodos abaixo e defina `GESTAO_ADAPTER=meusistema` no `.env`.

| Método | Retorno |
|---|---|
| `autenticar(login, senha)` | `{ id, nome }` ou `null` se as credenciais forem inválidas |
| `obterPerfil(id)` | `{ id, razaoSocial, nomeFantasia, cnpj, categoria, localidade, responsavel, email, telefone, site, instagram, situacao, associadoDesde, validadeCarteira, plano }` |
| `atualizarPerfil(id, dados)` | perfil atualizado. Campos editáveis: `responsavel, email, telefone, site, instagram` |
| `listarFinanceiro(id)` | `[{ id, competencia, vencimento, valor, status: 'aberto'\|'pago'\|'vencido', pagoEm?, linkPagamento?, pix? }]` |
| `listarDocumentos(id)` | `[{ id, titulo, tipo, data, url }]` |
| `listarComunicados(id)` | `[{ id, data, titulo, texto }]` |
| `listarEventos(id)` | `[{ id, titulo, data, local, tipo, vagas, vagasRestantes, inscrito }]` |
| `alterarInscricao(id, eventoId, inscrever)` | `{ ok: true }` — lança erro com `status` 404/409 quando não for possível |
| `listarDiretorio()` | associados ativos para a página pública: `[{ nome, categoria, localidade, logo?, site?, instagram? }]` |

Datas em ISO 8601 (`2026-12-20` ou `2026-12-20T18:30:00-03:00`). Valores em reais (número).

## Adaptador `rest` (pronto)

`rest.js` espera uma API REST com estas rotas (ajuste os blocos `MAPEAR` se forem diferentes):

```
POST   /associados/autenticar            { login, senha }  → { id, nome_fantasia }
GET    /associados/:id
PATCH  /associados/:id
GET    /associados/:id/mensalidades
GET    /associados/:id/documentos
GET    /associados/:id/comunicados
GET    /eventos?associado=:id
POST   /eventos/:eventoId/inscricoes      { associado_id }
DELETE /eventos/:eventoId/inscricoes/:id
GET    /associados?situacao=ativo&publico=1
```

Autenticação do site junto ao sistema: `Authorization: Bearer GESTAO_API_TOKEN`.
O token fica só no servidor — o navegador do associado nunca o vê.
