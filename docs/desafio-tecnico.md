# Desafio técnico — Desenvolvedor(a) Full Stack Júnior

Este documento registra a descrição do desafio técnico recebida para esta entrega, mantendo o escopo e os critérios de avaliação disponíveis no repositório.

## Objetivo e liberdade de produto

O desafio avalia desenvolvimento full stack, organização do código, integração externa, resolução de problemas e entrega de uma aplicação funcional. O candidato pode escolher produto, identidade visual, regras de negócio e tecnologias.

## Requisitos obrigatórios

- Aplicação full stack com API e persistência em banco de dados.
- Funcionalidade de pagamento em ambiente sandbox/staging, sem movimentação de dinheiro real.
- Uso de pelo menos um gateway listado no enunciado: **Juntos Se Faz** ou **Pagsmile**.
- Interface funcional e responsiva, formulário para iniciar transação, estado do pagamento e feedback de erro.
- No servidor: criação e consulta de pagamentos, validação dos dados, tratamento de erros e armazenamento seguro das credenciais.

## Requisitos técnicos da interface

A interface deve ser funcional e responsiva, permitir iniciar a transação, apresentar o estado do pagamento e dar feedback visual ao usuário quando há erro.

## Liberdade tecnológica

O enunciado não concede preferência a linguagem, framework, banco, arquitetura, identidade visual ou regras de negócio. A escolha do produto e das tecnologias é do candidato.

## Diferenciais

Autenticação, histórico de transações, webhooks (quando disponibilizados pelo gateway), testes automatizados, Docker, deploy, segurança e documentação da API.

## Organização do repositório

O enunciado orienta a **não fazer fork** do repositório original da empresa. A entrega deve ficar em repositório GitHub independente e acessível à equipe avaliadora.

## Critérios de avaliação do enunciado

| Critério | Peso |
| --- | ---: |
| Funcionalidade da aplicação | 25% |
| Integração com o gateway | 25% |
| Organização e qualidade do código | 20% |
| Segurança e validação de dados | 10% |
| Criatividade e experiência do usuário | 10% |
| Documentação | 10% |

## Entrega e uso de IA

O README da entrega deve explicar nome e objetivo da aplicação, tecnologias, execução local, variáveis de ambiente, gateway escolhido, integração, funcionalidades, uso de IA e link da aplicação hospedada se existir. Segredos não devem ser publicados; o enunciado solicita `.env.example` para demonstrar os nomes das variáveis.

O uso de IA é permitido e não é fator negativo, mas deve ser documentado com ferramentas utilizadas, etapas, funcionalidades/código apoiados, finalidade e forma de revisão/validação. Se nenhuma IA for usada, isso também deve ser declarado. O candidato deve compreender e explicar as decisões e o código.

Os links da entrega devem ser enviados em resposta ao e-mail recebido. O prazo indicado no arquivo fornecido é de três dias úteis a partir do envio do e-mail.

## Aderência observada nesta aplicação

| Item | Situação no código/documentação atual |
| --- | --- |
| Aplicação full stack, API e persistência | Implementadas com Next.js, Express e PostgreSQL/Prisma. |
| Pagamento em sandbox | Há integração Stripe por variáveis de teste. |
| Gateways mencionados no texto recebido | Juntos Se Faz ou Pagsmile. |
| Autorização posterior | O autor informa que recebeu autorização para utilizar Stripe nesta entrega. |
| Gateway implementado | Stripe Checkout em ambiente de teste. |
| Feedback e estado do pagamento | Há estados de pedido e telas de retorno; consulte [Gateway Stripe](gateway-stripe.md). |
| Documentação da API | Contrato em [api-contrato.md](api-contrato.md) e especificação em [openapi.yaml](openapi.yaml). |

Essa tabela separa o texto original da autorização posterior informada pelo autor. A documentação da integração e do seu estado de validação está em [gateway-stripe.md](gateway-stripe.md) e [gateway-validacao.md](gateway-validacao.md).

