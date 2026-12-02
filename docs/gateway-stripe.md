# Gateway Stripe — integração da aplicação

O pagamento é iniciado na API, concluído na página hospedada pelo Stripe e confirmado pelo webhook. A aplicação não deve considerar o redirecionamento de volta ao site como prova de pagamento: o status precisa ser confirmado no servidor.

## Fluxo

```mermaid
sequenceDiagram
  actor Cliente
  participant Web as Next.js
  participant API as API Express
  participant DB as PostgreSQL
  participant Stripe

  Cliente->>Web: Envia dados e itens da sacola
  Web->>API: POST /api/checkout
  API->>DB: Reserva estoque físico e grava pedido em transação
  API->>Stripe: Cria Checkout Session
  Stripe-->>API: URL e ID da sessão
  API->>DB: Salva sessão e URL do checkout
  API-->>Web: checkoutUrl
  Web-->>Stripe: Redireciona cliente
  Stripe-->>Web: Retorna à página do pedido
  Stripe->>API: Webhook com stripe-signature
  API->>DB: Confirma pedido mantendo a reserva
  Web->>API: Consulta status do pedido
```

1. O navegador envia IDs e quantidades. O servidor consolida itens repetidos e identifica os produtos ativos e quais requerem envio.
2. Preços, taxa fixa e total são calculados no servidor. Uma transação reserva o estoque físico e grava o pedido antes de solicitar a sessão Stripe.
3. O pedido começa `PENDING`. A URL do Checkout e o ID da sessão retornados pelo Stripe são associados ao pedido.
4. No retorno ao site, a página pode consultar o pedido. A URL não inclui o identificador da sessão Stripe. Para pedido pendente, a API recupera a sessão salva e sincroniza pagamento confirmado ou sessão expirada.
5. O webhook valida `stripe-signature` usando o corpo bruto. Em confirmação, a API converte a reserva em venda sem descontar estoque de novo.
6. Checkout de visitante emite um cookie de acesso HttpOnly específico do pedido; o `session_id` de retorno não libera dados pessoais.

### Estoque e concorrência

Todos os itens novos são físicos e reservados na transação que cria o pedido. Uma tentativa individual de cartão recusada não encerra a sessão nem libera a reserva, pois o comprador pode tentar novamente. Quando Stripe confirma pagamento, expiração ou encerramento, o estoque é convertido em venda ou devolvido. Se a API não consegue confirmar o encerramento de uma sessão aberta, o pedido permanece pendente com a reserva mantida; um webhook ou consulta posterior sincroniza o estado. Produtos digitais legados são arquivados e não podem ser comprados novamente.

`SHIPPING_FEE_CENTS` configura a taxa fixa em centavos. O endpoint `GET /api/shipping` expõe o valor para a interface; o checkout sempre recalcula no servidor. Como os novos produtos são todos físicos, a taxa é cobrada uma vez por pedido.

## Estados documentados no modelo

| Estado | Significado na aplicação |
| --- | --- |
| `PENDING` | Pedido criado, ainda sem confirmação final do pagamento. |
| `PAID` | Pagamento confirmado e baixa de estoque processada. |
| `FAILED` | O fluxo de pagamento foi encerrado com falha reportada pelo Stripe ou ocorreu falha ao criar a sessão. |
| `CANCELED` | A sessão de checkout expirou antes da confirmação. |
| `REFUND_PENDING` | A Stripe aceitou o estorno e ainda processa a confirmação. |
| `REFUNDED` | O estorno integral foi confirmado pela Stripe. |

O schema guarda `status` e `paymentStatus` com os mesmos valores. A interface apresenta mensagens distintas para falha, expiração/cancelamento e retorno do Checkout ainda pendente. Não trate `payment=success` ou `payment=canceled` na URL como autoridade: use o status obtido da API.

## Eventos Stripe tratados

- `checkout.session.completed` e `checkout.session.async_payment_succeeded`: quando `payment_status` está pago, confirma o pedido.
- `checkout.session.expired`: encerra como `CANCELED`.
- `checkout.session.async_payment_failed`: encerra como `FAILED`.
- `payment_intent.payment_failed`: não encerra o pedido, pois uma tentativa de cartão recusada pode ser repetida na mesma Checkout Session. O pedido só termina quando a sessão expira ou o Stripe reporta falha assíncrona definitiva.
- `charge.refunded`: confirma um estorno integral e finaliza pedidos em `PAID` ou `REFUND_PENDING`.
- `refund.updated` com estado `failed`: devolve o pedido pendente de estorno para `PAID`.

Outros eventos são reconhecidos como recebidos, mas não alteram o pedido neste serviço.

## Configuração local

1. Configure `STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET` em `apps/server/.env` usando credenciais de teste.
2. Com a API local no ar, encaminhe webhooks para ela usando a Stripe CLI:

   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

3. Copie o segredo `whsec_...` da CLI para `STRIPE_WEBHOOK_SECRET` e reinicie a API.
4. Faça uma compra no modo de teste e confirme o evento nos logs da CLI e do serviço `server`.

Sem chave Stripe, catálogo e navegação continuam disponíveis, mas o endpoint de checkout responde indisponível. A aplicação não implementa o simulador do projeto de referência; o gateway atualmente implementado é o Stripe, autorizado para esta entrega conforme informado pelo autor. Veja [Validação da integração](gateway-validacao.md) para os limites de evidência da conexão real.

