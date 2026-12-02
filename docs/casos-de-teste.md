# Casos de teste — Lyra Store

Este inventário foi montado a partir dos `it(...)` presentes nos arquivos Vitest atuais. Cada ID é um identificador documental para facilitar discussão e revisão; ele **não** existe no código. O comando `bun run docs:check-test-cases` confere IDs únicos, títulos e fontes válidos, verifica que todos os testes declarados nos arquivos `.test.ts`/`.spec.ts` de `apps/` e `packages/` aparecem na tabela e compara a contagem com o código.

## Como interpretar

- **API (Supertest):** exercita o Express por HTTP em memória; dependências são injetadas ou simuladas.
- **Unidade:** testa uma função, serviço, adaptador ou schema isoladamente.
- **Repositório (Prisma mock):** verifica chamadas e coordenação transacional usando mocks; não conecta a um PostgreSQL real.
- Os nomes entre aspas são os títulos literais encontrados no código. Parte deles está em inglês.
- A contagem abaixo é estática: 100 declarações `it(...)` em 10 arquivos de teste. Os casos expandidos por `it.each(...)` não são contados separadamente. A contagem não representa cobertura percentual.

## APP — Inicialização HTTP, erros, CORS e healthcheck

Fonte: [`apps/server/src/__tests__/app.test.ts`](../apps/server/src/__tests__/app.test.ts). Todos os casos usam Supertest e dependências de aplicação controladas pelo teste.

| ID | Título do teste no código |
| --- | --- |
| APP-01 | `responde com 200 OK` |
| APP-02 | `retorna status ok sem verificação de banco de dados` |
| APP-03 | `retorna status ok quando o banco de dados está acessível` |
| APP-04 | `retorna 503 quando o banco de dados está inacessível` |
| APP-05 | `retorna 404 JSON para rotas inexistentes` |
| APP-06 | `trata HttpError com statusCode e mensagem corretos` |
| APP-07 | `trata JSON inválido no corpo da requisição` |
| APP-08 | `oculta detalhes de erro interno em produção` |
| APP-09 | `mostra mensagem de erro em desenvolvimento` |
| APP-10 | `inclui headers CORS na resposta` |
| APP-11 | `permite métodos PUT, PATCH e DELETE` |
| APP-12 | `applies security headers and removes the Express signature` |
| APP-13 | `retorna 413 quando o corpo JSON excede o limite` |
| APP-14 | `não devolve o valor inválido do corpo nos detalhes do Zod` |
| APP-15 | `captura o rawBody apenas na rota do webhook` |
| APP-16 | `encaminha requisições /api/auth/* para o handler de autenticação` |

## AUTH — Configuração de origens e cookies

Fonte: [`packages/auth/src/__tests__/index.test.ts`](../packages/auth/src/__tests__/index.test.ts). São testes unitários das funções de configuração; não simulam cadastro/login completos.

| ID | Título do teste no código |
| --- | --- |
| AUTH-01 | `retorna um único origin sem separador` |
| AUTH-02 | `divide múltiplos origins separados por vírgula` |
| AUTH-03 | `remove espaços em branco entre origins` |
| AUTH-04 | `ignora entradas vazias entre origens válidas` |
| AUTH-05 | `remove origens duplicadas e barras finais` |
| AUTH-06 | `permite apenas origens válidas ao lado de entradas vazias` |
| AUTH-07 | `retorna true em produção com HTTPS` |
| AUTH-08 | `retorna false em produção sem HTTPS` |
| AUTH-09 | `retorna false em desenvolvimento com HTTPS` |
| AUTH-10 | `retorna false em desenvolvimento sem HTTPS` |
| AUTH-11 | `retorna false quando NODE_ENV é undefined` |
| AUTH-12 | `retorna false em ambiente de testes` |

## WEB — Resolução de URL da API e schemas do painel

Fontes: [`server-url.test.ts`](../apps/web/src/lib/__tests__/server-url.test.ts) e [`admin-form-schemas.test.ts`](../apps/web/src/lib/__tests__/admin-form-schemas.test.ts). São funções e schemas; não renderizam páginas no navegador.

| ID | Título do teste no código |
| --- | --- |
| WEB-01 | `retorna publicUrl no lado do cliente quando não há internalUrl` |
| WEB-02 | `retorna publicUrl no lado do cliente mesmo com internalUrl definida` |
| WEB-03 | `retorna internalUrl no lado do servidor quando disponível` |
| WEB-04 | `retorna publicUrl no lado do servidor quando internalUrl não está definida` |
| WEB-05 | `usa fallback http://localhost:3000 quando nenhuma URL é fornecida` |
| WEB-06 | `remove barra final da URL` |
| WEB-07 | `remove barra final da internalUrl no servidor` |
| WEB-08 | `prioriza SERVER_URL no ambiente de servidor quando definida` |
| WEB-09 | `usa NEXT_PUBLIC_SERVER_URL quando SERVER_URL não está definida` |
| WEB-10 | `allows an omitted category slug and reports the 60-character name limit` |
| WEB-11 | `rejects malformed category slugs and out-of-range display order` |
| WEB-12 | `validates product price, stock, required category and image` |

## STORE — Regras de sacola, categorias e produtos

Fonte: [`apps/server/src/__tests__/services.test.ts`](../apps/server/src/__tests__/services.test.ts). Testes unitários dos serviços com repositório de teste.

| ID | Título do teste no código |
| --- | --- |
| STORE-01 | `calcula subtotal e quantidade ignorando produto inativo` |
| STORE-02 | `limita adição ao estoque disponível` |
| STORE-03 | `rejeita produto inativo e quantidade acima do estoque` |
| STORE-04 | `gera slug a partir do nome quando omitido` |
| STORE-05 | `conflita com nomes duplicados e impede exclusão com produtos associados` |
| STORE-06 | `gera slug, valida categoria e bloqueia exclusão de produto comprado` |
| STORE-07 | `blocks reactivation of archived legacy digital products` |
| STORE-08 | `rejects archived legacy products from cart operations` |
| STORE-09 | `rejects attempts to create a digital product` |
| STORE-10 | `rejects unknown fields in API request schemas` |

## CHECKOUT — Autorização, pedido e webhooks

Fonte: [`apps/server/src/__tests__/checkout.test.ts`](../apps/server/src/__tests__/checkout.test.ts). A suíte usa Supertest, repositório e gateway Stripe controlados pelo teste; não faz chamadas ao Stripe nem ao PostgreSQL reais.

| ID | Título do teste no código |
| --- | --- |
| CHECKOUT-01 | `requires authentication for cart routes` |
| CHECKOUT-02 | `blocks customer role and allows admin role on admin routes` |
| CHECKOUT-03 | `validates and creates an admin category without a manually supplied slug` |
| CHECKOUT-04 | `cria checkout com payload válido e retorna 201 com orderId e checkoutUrl` |
| CHECKOUT-05 | `mantém pedido e estoque reservados se não consegue confirmar o fechamento da sessão Stripe` |
| CHECKOUT-06 | `libera reserva quando Stripe confirma que a sessão aberta foi encerrada` |
| CHECKOUT-07 | `rejeita payload inválido com 400 (sem items)` |
| CHECKOUT-08 | `rejeita payload inválido com 400 (sem customerName)` |
| CHECKOUT-09 | `retorna 404 se produto não existe` |
| CHECKOUT-10 | `retorna 409 se estoque é insuficiente` |
| CHECKOUT-11 | `retorna 503 se Stripe não está configurado` |
| CHECKOUT-12 | `bloqueia pedido de visitante sem o cookie de acesso` |
| CHECKOUT-13 | `sincroniza com Stripe quando pedido está PENDING e tem stripeSessionId` |
| CHECKOUT-14 | `retorna 404 para pedido inexistente` |
| CHECKOUT-15 | `processa checkout.session.completed e atualiza pedido para PAID` |
| CHECKOUT-16 | `processa checkout.session.async_payment_succeeded e confirma o pedido` |
| CHECKOUT-17 | `processa checkout.session.async_payment_failed como falha` |
| CHECKOUT-18 | `processa checkout.session.expired e marca pedido como CANCELED` |
| CHECKOUT-19 | `mantém o pedido pendente quando uma tentativa de cartão falha` |
| CHECKOUT-20 | `retorna 400 quando stripe-signature está ausente` |
| CHECKOUT-21 | `retorna evento ignorado para evento desconhecido` |
| CHECKOUT-22 | `bloqueia download sem autenticação do dono` |
| CHECKOUT-23 | `só libera o arquivo depois de o pedido estar pago` |
| CHECKOUT-24 | `entrega o arquivo privado ao dono do pedido pago` |
| CHECKOUT-25 | `bloqueia a compra de um produto legado arquivado` |
| CHECKOUT-26 | `cobra o frete fixo uma vez em um pedido com vários produtos físicos` |
| CHECKOUT-27 | `cancela pedido pendente encerrando a sessão do Stripe e liberando reserva` |
| CHECKOUT-28 | `nega cancelamento de pedido de outra conta` |
| CHECKOUT-29 | `solicita estorno idempotente ao Stripe antes de marcar o pedido estornado` |
| CHECKOUT-30 | `mantém estado de processamento quando o Stripe aceita estorno pendente` |
| CHECKOUT-31 | `finaliza o pedido quando o Stripe confirma um estorno pendente` |

## STRIPE — Validação de assinatura e mapeamento de eventos

Fonte: [`apps/server/src/__tests__/stripe.test.ts`](../apps/server/src/__tests__/stripe.test.ts). Usa o SDK Stripe para construir fixtures assinadas localmente; não é teste de conectividade com a plataforma.

| ID | Título do teste no código |
| --- | --- |
| STRIPE-01 | `verifica assinatura real do payload bruto e mapeia pagamento assíncrono` |
| STRIPE-02 | `rejeita assinatura inválida` |
| STRIPE-03 | `retorna indisponível quando falta o segredo de webhook` |
| STRIPE-04 | `valida assinatura e mapeia estorno integral da Stripe` |

## INVENTORY — Baixa de estoque e idempotência do pedido pago

Fontes: [`store-repository.test.ts`](../apps/server/src/__tests__/store-repository.test.ts) (Prisma mock) e [`database.integration.test.ts`](../apps/server/src/__tests__/database.integration.test.ts) (PostgreSQL real, quando `RUN_DB_INTEGRATION_TESTS=true`).

| ID | Título do teste no código |
| --- | --- |
| INVENTORY-01 | `deducts inventory conditionally and only then marks the order paid` |
| INVENTORY-02 | `does not mark a payment fulfilled when stock is insufficient` |
| INVENTORY-03 | `does not deduct inventory again when another delivery already claimed the order` |
| INVENTORY-04 | `returns an already-paid order without touching stock` |
| INVENTORY-05 | `allows only one concurrent checkout to reserve the final unit` |
| INVENTORY-06 | `returns a reserved unit once when an order reaches a terminal state` |
| INVENTORY-07 | `converts a reservation to a sale without deducting stock twice` |

## STORAGE — Integração S3 compatível

Fonte: [`apps/server/src/__tests__/s3.test.ts`](../apps/server/src/__tests__/s3.test.ts). As chamadas do SDK são substituídas por mocks; não exige RustFS ou bucket remoto.

| ID | Título do teste no código |
| --- | --- |
| STORAGE-01 | `creates bucket policy once and uploads a normalized object key` |
| STORAGE-02 | `creates the bucket when the initial head request fails` |
| STORAGE-03 | `sanitizes uploaded image names and uses the MIME extension` |
| STORAGE-04 | `keeps the legacy downloads bucket private and rejects invalid object keys` |

## FULFILLMENT — Expedição de pedidos físicos

Fontes: [`checkout.test.ts`](../apps/server/src/__tests__/checkout.test.ts) (API e transições) e [`database.integration.test.ts`](../apps/server/src/__tests__/database.integration.test.ts) (persistência real em PostgreSQL no CI).

| ID | Título do teste no código |
| --- | --- |
| FULFILLMENT-01 | `requires an admin role to update order fulfillment` |
| FULFILLMENT-02 | `advances a paid order to preparation and returns its fulfillment state` |
| FULFILLMENT-03 | `rejects shipment before payment and skips in the fulfillment sequence` |
| FULFILLMENT-04 | `persists the paid order fulfillment sequence and optional tracking code` |

## Limites de cobertura identificados

O inventário descreve apenas verificações encontradas nos arquivos de teste. Na busca atual não há suite Playwright/E2E; os testes web cobrem resolução de URLs e schemas administrativos, não fluxos renderizados completos. A suíte de pedidos não usa PostgreSQL real e não valida o checkout contra a Stripe real. Também não há teste visual automatizado das screenshots.

Esses pontos são oportunidades de cobertura, não evidência de defeitos. Se forem adicionados testes de navegador ou integração real, registre-os em uma seção própria e mantenha separados dos casos unitários e de API com doubles.

