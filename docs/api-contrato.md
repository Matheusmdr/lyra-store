# Contrato da API — Lyra Store

A API Express fica em `apps/server` e, no Compose local, responde em `http://localhost:3000`. As rotas de loja usam o prefixo `/api`; `GET /health` e `GET /` ficam na raiz. A autenticação Better Auth é servida em `/api/auth/*`.

As rotas e validações em execução são definidas principalmente em `apps/server/src/routes/store.routes.ts` e `apps/server/src/schemas/store.schema.ts`. O contrato legível por ferramentas está em [`openapi.yaml`](openapi.yaml); ambos são mantidos manualmente, então o código e os schemas em execução são a fonte autoritativa quando houver divergência.

## Saúde

| Método | Caminho | Acesso | Comportamento |
| --- | --- | --- | --- |
| `GET` | `/` | Público | Retorna `OK`, útil para verificar que o processo HTTP responde. |
| `GET` | `/health` | Público | Verifica a conexão com o banco; retorna `503` quando a consulta falha. |

## Catálogo público

| Método | Caminho | Acesso | Descrição |
| --- | --- | --- | --- |
| `GET` | `/api/products` | Público | Lista produtos conforme busca, categoria e ordenação. Ordenações: `featured`, `price_asc`, `price_desc`, `name_asc`. |
| `GET` | `/api/products/:slug` | Público | Busca um produto de vitrine pelo slug. |
| `GET` | `/api/categories` | Público | Lista categorias disponíveis na vitrine. |
| `GET` | `/api/shipping` | Público | Retorna a taxa fixa de envio configurada em centavos. |

Parâmetros de `GET /api/products`:

| Parâmetro | Tipo/restrição | Padrão |
| --- | --- | --- |
| `search` | Texto não vazio, até 120 caracteres. | Sem busca |
| `category` | Texto não vazio. | Todas |
| `sort` | `featured`, `price_asc`, `price_desc` ou `name_asc`. | `featured` |

Não há paginação nesse schema. A busca e ordenação disponíveis na interface não implicam suporte a parâmetros de página.

## Sacola e pedidos

| Método | Caminho | Acesso | Descrição |
| --- | --- | --- | --- |
| `GET` | `/api/cart` | Autenticado | Lê a sacola persistida do usuário. |
| `POST` | `/api/cart/items` | Autenticado | Adiciona produto e quantidade. |
| `PATCH` | `/api/cart/items/:productId` | Autenticado | Atualiza a quantidade; `0` remove o item. |
| `DELETE` | `/api/cart/items/:productId` | Autenticado | Remove um produto da sacola. |
| `DELETE` | `/api/cart` | Autenticado | Limpa a sacola. |
| `POST` | `/api/cart/merge` | Autenticado | Mescla itens locais enviados pelo cliente com a sacola persistida. |
| `POST` | `/api/checkout` | Sessão opcional | Cria o pedido e uma sessão Stripe Checkout. |
| `GET` | `/api/payments/:id` | Sessão/cookie do pedido | Cliente autenticado consulta os próprios pedidos; visitante usa cookie HttpOnly específico emitido no checkout. `session_id` Stripe não autoriza acesso. |
| `GET` | `/api/orders` | Autenticado | Lista os pedidos do usuário atual. |
| `GET` | `/api/orders/:id` | Autenticado | Consulta um pedido do usuário ou do administrador. |
| `POST` | `/api/orders/:id/cancel` | Autenticado | Cancela pedido próprio pendente e encerra a Checkout Session. |
| `POST` | `/api/orders/:id/refund` | Autenticado | Solicita estorno integral do pedido próprio pago. |
| `GET` | `/api/payments/:id/download/:productId` | Cliente/visitante autorizado | Entrega arquivo privado após pagamento confirmado. |

Exemplo do corpo mínimo aceito pelo checkout (o valor é sempre revalidado no servidor):

```json
{
  "customerName": "Ana Silva",
  "customerEmail": "ana@example.com",
  "shippingAddress": "Rua das Flores, 123, São Paulo, SP",
  "items": [
    { "productId": "id-do-produto", "quantity": 1 }
  ]
}
```

`customerDocument` é opcional. `shippingAddress` é obrigatório em todos os pedidos. Quantidades precisam ser inteiros entre 1 e 99; um pedido pode conter até 50 linhas. Nome, e-mail e demais limites estão em `checkoutSchema`.

O contrato dos itens enviados pelo cliente é:

```json
{ "productId": "id-do-produto", "quantity": 2 }
```

Ao adicionar à sacola, produto inexistente/inativo retorna `404`; produto sem estoque retorna `409`. A loja aceita somente produtos físicos: endereço é obrigatório e a taxa fixa incide uma vez em cada pedido. O estoque é reservado atomicamente e devolvido quando Stripe confirma um estado terminal de falha, cancelamento ou expiração. Recusa de uma tentativa de cartão não encerra a sessão. Se não for possível confirmar o estado de uma sessão criada, o pedido permanece pendente e a reserva é mantida até a sessão ser sincronizada. Stripe sem configuração retorna `503`. Preços e frete são calculados pela API.

`GET /api/shipping` retorna `{ "shippingFeeCents": number }`. O valor vem de `SHIPPING_FEE_CENTS` e é aplicado uma vez em cada pedido, pois o catálogo aceita somente produtos físicos.

## Ações do cliente sobre pedidos

`POST /api/orders/:id/cancel` exige sessão e propriedade do pedido. Só cancela pedidos pendentes; encerra a sessão aberta no Stripe antes de marcar o estado e liberar o estoque reservado. `POST /api/orders/:id/refund` exige que o pedido próprio esteja pago; solicita estorno integral idempotente ao Stripe. O pedido fica `REFUND_PENDING` enquanto o gateway processa, muda para `REFUNDED` quando confirmado e volta para `PAID` se o Stripe reportar falha. Pedidos de visitante não expõem essas ações nesta versão.

`GET /api/payments/:id/download/:productId` permanece disponível somente para preservar downloads de pedidos digitais antigos já pagos; a loja não cria novos produtos digitais nem recebe novos arquivos.

As rotas de categorias aceitam `name` (2–60 caracteres), `slug` opcional (2–60; minúsculas, números e hífens), `sortOrder` inteiro de 0 a 1000 e `active`. O slug é gerado a partir do nome quando omitido.

As rotas de produtos aceitam `name` (2–120), `slug` opcional (2–120), `subtitle` (3–180), `description` (10–2000), `priceCents` inteiro de 100 a 100.000.000, `categoryId`, `imageUrl`, `badge` opcional até 40 caracteres, até 12 entradas em `specs` (100 caracteres cada), `stock` inteiro de 0 a 100.000 e `active`. Novos produtos sempre exigem envio. `PATCH` usa os mesmos campos como opcionais, mas exige ao menos um campo. Produtos digitais já associados a pedidos são arquivados pela migration para preservar o histórico.

Os endpoints `POST /api/cart/merge` aceitam `{ "items": [...] }` com até 50 itens. Produtos que deixaram de existir, estão inativos ou sem estoque são ignorados durante a mesclagem; quantidades são limitadas ao estoque atual.

## Administração

Todas as rotas abaixo exigem sessão com papel `ADMIN`. A proteção é feita na API, independentemente da navegação/visibilidade da interface.

| Método | Caminho | Descrição |
| --- | --- | --- |
| `GET`, `POST` | `/api/admin/products` | Lista e cria produtos. |
| `PATCH`, `DELETE` | `/api/admin/products/:id` | Atualiza ou exclui produto. |
| `GET`, `POST` | `/api/admin/categories` | Lista e cria categorias. |
| `PATCH`, `DELETE` | `/api/admin/categories/:id` | Atualiza ou exclui categoria. |
| `POST` | `/api/admin/upload` | Recebe o campo multipart `file` e envia uma imagem ao storage. |
| `GET` | `/api/admin/orders` | Lista pedidos para administração. |
| `PATCH` | `/api/admin/orders/:id/fulfillment` | Avança a expedição de um pedido pago. |

O upload é limitado a 5 MB e aceita imagens JPEG, PNG, WebP, SVG, AVIF e GIF no controller atual. A configuração de storage é necessária para completar essa operação.

A expedição segue `UNFULFILLED → PROCESSING → SHIPPED → DELIVERED`. Só pedidos pagos podem avançar, e cada chamada só aceita a etapa seguinte; chamadas concorrentes não pulam estados. Ao marcar como enviado, o admin pode incluir `trackingCode` (opcional, até 120 caracteres). O estado e as datas de envio/entrega aparecem nos detalhes do pedido do cliente.

## Pagamentos

| Método | Caminho | Acesso | Descrição |
| --- | --- | --- | --- |
| `POST` | `/api/webhooks/stripe` | Assinatura Stripe | Processa eventos Stripe com o corpo bruto e o cabeçalho `stripe-signature`. |

Consulte [Gateway Stripe](gateway-stripe.md) para eventos reconhecidos, transições e configuração local.

## Autenticação e erros

Better Auth publica os fluxos de cadastro, login, sessão e logout em `/api/auth/*`. As telas web usam cookies de sessão; rotas protegidas resolvem a sessão no servidor. A API retorna `401` para ausência de sessão e `403` quando há sessão sem autorização suficiente.

Erros de negócio e validação têm formato JSON simples, por exemplo:

```json
{ "error": "Dados inválidos", "issues": [] }
```

O middleware central em `apps/server/src/app.ts` diferencia:

| Origem | Exemplo de resposta | Status típico |
| --- | --- | --- |
| `HttpError` | `{ "error": "Estoque insuficiente" }` | O definido pela regra, como 401, 403, 404, 409 ou 503 |
| Validação Zod | `{ "error": "Dados inválidos", "issues": [...] }` | 400 |
| JSON inválido | `{ "error": "JSON inválido no corpo da requisição" }` | 400 |
| Rota não encontrada | `{ "error": "Rota não encontrada", "path": "/rota" }` | 404 |
| Erro inesperado | Mensagem genérica em produção; detalhes de desenvolvimento fora de produção | 500 |

Objetos de entrada são validados com schemas Zod estritos: campos desconhecidos são rejeitados. O parser JSON aceita corpos de até 100 KB; o webhook Stripe recebe o corpo original para validação da assinatura.

Não há um `code` de erro estável compartilhado em todas as respostas hoje. Clientes devem usar status HTTP e mensagens apropriadas, sem depender de campos não uniformes. Ao integrar um cliente, consulte `apps/server/src/app.ts`, que concentra o middleware de erros.

