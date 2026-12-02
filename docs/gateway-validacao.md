# Validação do gateway de pagamento

## Estado da evidência

**Integração documentada:** Stripe Checkout. O autor confirmou a conclusão manual de uma compra pelo fluxo local usando credenciais de teste da Stripe. Essa validação cobre o checkout apresentado ao usuário; não há registro separado de entrega de webhook pela Stripe CLI. Os testes automatizados cobrem casos adicionais com doubles ou assinaturas geradas pelo SDK.

| Verificação | Evidência disponível | Limite |
| --- | --- | --- |
| Criar Checkout Session e tratar URL retornada | Checkout service e testes com gateway simulado. | Não prova conectividade com credenciais reais. |
| Validar assinatura de webhook | Teste Stripe gera assinatura válida para payload e rejeita uma inválida. | Não substitui entrega real pelo endpoint da Stripe. |
| Eventos de sucesso, falha assíncrona e expiração | Casos em `checkout.test.ts` usam eventos injetados. | Não verifica retry ou configuração do dashboard Stripe. |
| Sincronizar pedido pendente consultando a sessão | Caso automatizado com gateway simulado. | Sem sessão Stripe real. |
| Concluir compra pelo checkout hospedado | Fluxo local concluído manualmente pelo autor com credenciais de teste. | Não há evidência versionada de evento de webhook ou identificador da transação. |

Os casos e títulos exatos estão em [Casos de teste](casos-de-teste.md), seções `CHECKOUT` e `STRIPE`.

## Roteiro para validação manual em modo de teste

Com Stripe CLI, credenciais de teste e aplicação local:

1. Defina `STRIPE_SECRET_KEY` em `apps/server/.env` com uma chave de teste `sk_test_...`.
2. Inicie a stack e encaminhe webhooks para a API:

   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

3. Copie o segredo `whsec_...` que a CLI imprimir para `STRIPE_WEBHOOK_SECRET` e reinicie o servidor.
4. Inicie uma compra pela interface e conclua-a no Checkout em modo de teste. Use os dados de cartão de teste publicados pela Stripe; não use cartão real.
5. Confirme que a CLI recebeu `checkout.session.completed`, que a API aceitou a assinatura e que o pedido passou a `PAID`.
6. Repita com um checkout expirado/cancelado e confirme o estado correspondente no pedido e a mensagem exibida pela interface.
7. Guarde evidência sem tokens, cookies, dados pessoais ou identificadores sensíveis.

## Gateway autorizado para a entrega

O arquivo local do enunciado lista **Juntos Se Faz ou Pagsmile**. O autor informa que recebeu autorização da equipe para utilizar Stripe nesta entrega; portanto, a integração atual documenta a opção autorizada. A compra manual em modo de teste foi concluída; isso não substitui o registro separado de testes de webhook descrito acima.

