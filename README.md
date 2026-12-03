# Lyra Store

**E-commerce full stack para tecnologia e acessórios de setup.** Catálogo, carrinho, checkout com Stripe, conta de cliente e painel administrativo em uma aplicação TypeScript com interface Liquid Glass.

[![Bun](https://img.shields.io/badge/Bun-1.4.5-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Stripe](https://img.shields.io/badge/Payments-Stripe-635BFF?logo=stripe&logoColor=white)](https://stripe.com/)


## Sobre o projeto

Este repositório contém a solução desenvolvida para o **desafio técnico de Desenvolvedor(a) Full Stack Júnior da Juntos Se Faz**. A proposta dá liberdade para definir o produto e exige uma aplicação full stack com pagamento em sandbox/staging, persistência, validação e documentação. O resumo dos requisitos recebidos está em [`docs/desafio-tecnico.md`](docs/desafio-tecnico.md).

A Lyra Store simula a operação de uma loja online de produtos para setup: a pessoa navega pelo catálogo, filtra e compara itens, adiciona produtos à sacola, finaliza a compra pelo Stripe e acompanha o pedido.

## Vitrine

As capturas mostram a interface atual em desktop e mobile com os sete itens físicos do seed inicial. Para documentar apenas a apresentação, a resposta do catálogo foi fornecida como fixture local; elas não representam uma compra real ou validação do backend.

| Desktop | Mobile |
| --- | --- |
| ![Vitrine Lyra em desktop](docs/screenshots/loja-desktop.png) | ![Vitrine Lyra em celular](docs/screenshots/loja-mobile.png) |

O arquivo do enunciado recebido lista Juntos Se Faz e Pagsmile como opções de gateway. **A equipe autorizou o uso do Stripe para esta entrega**, conforme informado pelo autor; a integração atual usa Stripe em ambiente de testes. O resumo do enunciado e essa autorização estão registrados em [`docs/desafio-tecnico.md`](docs/desafio-tecnico.md).

O projeto também inclui uma área administrativa em rota própria. Produtos, categorias e pedidos são gerenciados em `/admin`, com autorização verificada pela API.

## Funcionalidades

### Experiência de compra

- Catálogo com busca, categorias, ordenação, preço, disponibilidade e detalhes dos produtos.
- Carrinho de visitante persistido no navegador e carrinho de cliente salvo no PostgreSQL; os itens locais são mesclados após o login.
- Checkout hospedado pelo Stripe. O servidor valida os itens e calcula o total usando os preços do banco.
- Catálogo e novos cadastros administrativos contêm somente produtos físicos, com endereço de entrega, estoque e frete.
- Taxa fixa de envio em centavos, configurável por `SHIPPING_FEE_CENTS` e aplicada uma vez por pedido.
- Estoque físico reservado junto da criação do pedido e liberado quando o checkout termina em estado definitivo de falha, cancelamento ou expiração.
- Histórico de pedidos e página de detalhes com o estado do pagamento e o progresso da entrega.
- Cancelamento de pedido pendente com encerramento da sessão Stripe e liberação do estoque reservado; pedido pago pode solicitar estorno integral idempotente.
- Cadastro, login e sessão com Better Auth.

### Administração

- Painel independente da vitrine em `/admin`, com navegação para produtos, categorias e pedidos.
- Criação, edição, ativação e exclusão de produtos e categorias.
- Upload de imagens para armazenamento compatível com S3, via RustFS no ambiente local.
- Consulta dos pedidos, avanço da expedição de pedidos pagos e inclusão opcional do código de rastreio.
- Rotas administrativas protegidas por perfil `ADMIN` no servidor.

### Pagamentos e consistência

- Criação de sessão Stripe Checkout e sincronização do pagamento.
- Webhook Stripe validado com a assinatura `stripe-signature` sobre o corpo original da requisição.
- Atualização idempotente do pedido e baixa transacional de estoque após confirmação.
- Tratamento de pagamentos concluídos, expirados ou com falha, incluindo eventos assíncronos.

## Arquitetura

```mermaid
flowchart LR
    Cliente[Navegador] --> Web[Next.js]
    Web --> API[API Express]
    API --> DB[(PostgreSQL)]
    API --> Auth[Better Auth]
    API --> Stripe[Stripe Checkout]
    Stripe --> Hook[Webhook Stripe]
    Hook --> API
    API --> PublicStorage[Bucket público de imagens]
    API --> PrivateStorage[Storage privado legado para pedidos digitais antigos]
```

O front-end e a API ficam em aplicações separadas no monorepo. A API concentra regras de catálogo, carrinho, checkout e administração; Prisma acessa o PostgreSQL, e os arquivos de produto usam uma interface compatível com S3.

## Tecnologias

| Área | Tecnologias |
| --- | --- |
| Front-end | Next.js 16, React 19, TypeScript, Tailwind CSS v4 |
| Componentes e formulários | shadcn/ui sobre Base UI, TanStack Form, Zod |
| API | Node.js, Express 5, TypeScript, Stripe SDK |
| Dados | PostgreSQL 18, Prisma 7 e `@prisma/adapter-pg` |
| Autenticação | Better Auth com sessões e perfis de usuário |
| Armazenamento local | RustFS, compatível com S3 |
| Ferramentas | Bun workspaces, Docker Compose, Vitest e Supertest |

## Estrutura do repositório

```text
apps/
  web/                 Loja Next.js e rotas da interface
  server/              API Express e integrações
packages/
  auth/                Configuração do Better Auth
  contracts/           Schemas e tipos compartilhados da API
  db/                  Schema, migrations, cliente Prisma e seed
  ui/                  Componentes compartilhados e tokens visuais
  config/              Configuração base de TypeScript
docker-compose.yml     Serviços locais: web, server, PostgreSQL e RustFS
```

## Executar com Docker

**Pré-requisitos:** Docker Desktop com Docker Compose e Bun 1.4.5 para os comandos do monorepo.

1. Crie o arquivo de variáveis local:

   ```bash
   cp .env.example .env
   ```

2. Para usar o checkout, preencha `STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET` com credenciais de teste do Stripe. Para navegar pelo catálogo, o Stripe não é necessário.

3. Suba os serviços:

   ```bash
   docker compose up -d --build
   ```

O serviço `server` aplica as migrations e cria o seed antes de iniciar. O `web` espera o healthcheck da API.

| Serviço | Endereço local |
| --- | --- |
| Vitrine e painel | [http://localhost:3001](http://localhost:3001) |
| API | [http://localhost:3000](http://localhost:3000) |
| Healthcheck da API | [http://localhost:3000/health](http://localhost:3000/health) |
| Console RustFS | [http://localhost:9001](http://localhost:9001) |

Verifique o estado e acompanhe os logs com:

```bash
docker compose ps
docker compose logs -f server web
```

Se `server` ficar `unhealthy` e o web não iniciar, consulte também os logs do banco e teste o endpoint que define a saúde da API:

```bash
docker compose logs --tail=200 server postgres
curl -i http://localhost:3000/health
```

O healthcheck da API executa uma consulta ao PostgreSQL. Portanto, processo Node ativo não basta: migrations, credenciais e conectividade com o serviço `postgres` também precisam estar corretas.

## Desenvolvimento local

Copie os exemplos de ambiente e instale as dependências:

```bash
cp .env.example .env
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env
bun install
```

Confira os segredos e as URLs em `apps/server/.env`. O PostgreSQL deve estar acessível em `localhost:5432`.

```bash
bun run db:start
bun run db:migrate:deploy
bun run db:seed
bun run dev
```

O servidor semeia o catálogo automaticamente se o banco ainda não tiver produtos. O RustFS é opcional para navegar e comprar; para testar upload local, inicie-o com `docker compose up -d rustfs`.

### Contas de demonstração

As contas de demonstração ficam ativadas por padrão no ambiente local, incluindo Docker Compose e os arquivos `.env.example`. O servidor cria as contas durante a inicialização do seed, e a tela de login mostra os atalhos para preenchimento das credenciais.

- Para desativá-las no Compose, defina `ENABLE_DEMO_ACCOUNTS=false` e `NEXT_PUBLIC_ENABLE_DEMO_ACCOUNTS=false` no `.env` da raiz e reconstrua a aplicação.
- Em desenvolvimento local, defina `ENABLE_DEMO_ACCOUNTS=false` em `apps/server/.env` e `NEXT_PUBLIC_ENABLE_DEMO_ACCOUNTS=false` em `apps/web/.env`, depois reinicie os serviços.

Com a opção habilitada, as credenciais locais são:

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Administrador | `admin@lyra.store` | `Admin@12345` |
| Cliente | `cliente@lyra.store` | `Cliente@12345` |

A API recusa iniciar em produção se `ENABLE_DEMO_ACCOUNTS=true`; nunca use essas contas em uma instalação pública.
## Stripe em ambiente local

Configure `STRIPE_SECRET_KEY` em `apps/server/.env` e encaminhe os eventos de teste para a API:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Copie o segredo `whsec_...` informado pela Stripe CLI para `STRIPE_WEBHOOK_SECRET`. A API valida a assinatura do webhook antes de processar os eventos.

## Variáveis principais

Os arquivos `.env.example` contêm os valores usados pelo ambiente local. Não coloque credenciais reais no Git.

| Variável | Uso |
| --- | --- |
| `BETTER_AUTH_SECRET` | Assinatura das sessões Better Auth; use um segredo próprio fora do ambiente local. |
| `BETTER_AUTH_URL` | URL base do serviço de autenticação. |
| `CORS_ORIGIN` | Lista separada por vírgulas de origens web permitidas pela API. |
| `DATABASE_URL` | Conexão do servidor com PostgreSQL. |
| `POSTGRES_DB`, `POSTGRES_PASSWORD` | Banco e senha inicial do serviço PostgreSQL no Compose. |
| `PORT` | Porta HTTP da API; padrão `3000`. |
| `NEXT_PUBLIC_SERVER_URL` | URL da API acessada pelo navegador. |
| `SERVER_URL` | URL interna da API usada pelo Next.js no Compose. |
| `WEB_APP_URL` | URL da interface usada nos links de retorno do checkout. |
| `STRIPE_SECRET_KEY` | Chave secreta para criar e consultar sessões Stripe Checkout. |
| `STRIPE_WEBHOOK_SECRET` | Segredo para validar eventos enviados pela Stripe. |
| `SHIPPING_FEE_CENTS` | Taxa fixa cobrada uma vez quando houver item físico, em centavos; padrão `1990` (R$ 19,90). |
| `ENABLE_DEMO_ACCOUNTS`, `NEXT_PUBLIC_ENABLE_DEMO_ACCOUNTS` | Ativam as contas de demonstração localmente; bloqueadas em produção pelo servidor. |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_URL` | Acesso e URL pública do armazenamento compatível com S3. |

## API

Todas as rotas abaixo usam o prefixo `/api`, exceto `GET /health`.

| Grupo | Rotas principais |
| --- | --- |
| Catálogo | `GET /api/products`, `GET /api/products/:slug`, `GET /api/categories`, `GET /api/shipping` |
| Autenticação | `/api/auth/*` — endpoints Better Auth para cadastro, login, sessão e logout |
| Carrinho | `GET /api/cart`, `POST /api/cart/items`, `PATCH /api/cart/items/:productId`, `DELETE /api/cart/items/:productId`, `DELETE /api/cart`, `POST /api/cart/merge` |
| Checkout e pedidos | `POST /api/checkout`, `GET /api/payments/:id`, `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/cancel`, `POST /api/orders/:id/refund`, `GET /api/payments/:id/download/:productId` |
| Pagamentos | `POST /api/webhooks/stripe` |
| Produtos admin | `GET/POST /api/admin/products`, `PATCH/DELETE /api/admin/products/:id` |
| Categorias admin | `GET/POST /api/admin/categories`, `PATCH/DELETE /api/admin/categories/:id` |
| Outros admin | `POST /api/admin/upload`, `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/fulfillment` |

As rotas de carrinho exigem autenticação; as rotas `/api/admin/*` exigem um usuário com perfil `ADMIN`.
O endpoint de download existe somente para pedidos digitais antigos já pagos. O catálogo, os novos produtos e os novos pedidos aceitam apenas itens físicos.
O contrato está em [`docs/api-contrato.md`](docs/api-contrato.md), e a especificação legível por ferramentas fica em [`docs/openapi.yaml`](docs/openapi.yaml). O OpenAPI não é atualmente publicado em uma interface Swagger dentro da aplicação.

## Verificações

```bash
bun run check-types
bun run test
bun run docs:check-test-cases
bun run --filter web build
bun run --filter server build

# Com banco de teste migrado e acessível:
RUN_DB_INTEGRATION_TESTS=true bun run test
```

Os pacotes de servidor, autenticação e web mantêm suas suítes Vitest. Os testes da API usam Supertest; as integrações externas são verificadas com doubles nos testes automatizados.
O inventário de [casos de teste](docs/casos-de-teste.md) descreve as 100 declarações `it(...)` encontradas no repositório e distingue testes com mocks das integrações reais. `docs:check-test-cases` compara a tabela com os testes-fonte; não executa a suíte. Quatro casos de PostgreSQL real são ignorados por padrão. Para executá-los, habilite `RUN_DB_INTEGRATION_TESTS=true` e use um banco migrado.
Este recorte não inclui um workflow de CI versionado. Execute os comandos acima antes de integrar alterações.

## Principais decisões técnicas

| Decisão observável | Efeito no sistema |
| --- | --- |
| Next.js e Express são serviços separados no monorepo. | URLs públicas do browser e URLs internas do Compose têm configurações distintas. |
| O servidor calcula preços e totais usando o PostgreSQL. | O navegador envia IDs/quantidades; não define o valor cobrado. |
| O Stripe Checkout é hospedado pelo gateway. | A loja guarda o ID/URL da sessão e confirma estados no servidor. |
| O estado chega por webhook assinado e consulta de sessão pendente. | O parâmetro de retorno do browser não serve como prova de pagamento. |
| Estoque físico é reservado na criação do pedido. | Uma transação impede duas sessões de venderem a mesma unidade; a reserva só é liberada quando o pedido termina ou o Stripe confirma que a sessão foi encerrada. |
| Taxa fixa é aplicada no servidor. | O navegador consulta o valor; o Stripe recebe a mesma taxa salva no pedido. |
| As imagens usam uma interface S3 compatível. | RustFS é usado localmente; endpoint e bucket ficam configuráveis. |

As implicações e limitações estão detalhadas em [Gateway Stripe](docs/gateway-stripe.md) e [Validação da integração](docs/gateway-validacao.md).

## Segurança

- O servidor calcula o total com os preços do banco, em centavos.
- As rotas administrativas validam o papel `ADMIN` na API.
- O webhook processa eventos após validar a assinatura Stripe sobre o payload bruto.
- Pedidos de visitante só podem ser consultados pelo cookie HttpOnly específico emitido no checkout; `session_id` do Stripe não autoriza leitura de dados pessoais.
- A reserva e liberação de estoque são transacionais e condicionadas ao pedido pendente.
- Segredos devem ficar em arquivos de ambiente locais, nunca no Git.
- Os valores padrão do Compose são para desenvolvimento e não devem ser expostos diretamente à internet.

## Uso de inteligência artificial

O desenvolvedor usou OpenAI Codex como apoio técnico nas seguintes atividades:

- Aceleração de boilerplate e refatoração de componentes e formulários nos workspaces `apps/web` e `apps/server`, com apoio à revisão de tipagem TypeScript e validações Zod.
- Apoio à escrita e expansão dos testes automatizados do web e do servidor, incluindo `apps/web/src/lib/__tests__/admin-form-schemas.test.ts` e `apps/server/src/__tests__/checkout.test.ts`.
- Organização da documentação do projeto, incluindo `docs/casos-de-teste.md`, `docs/openapi.yaml` e os guias de execução e integração.

## Limites do ambiente local

- O checkout depende de credenciais Stripe válidas; sem elas, a navegação e o catálogo continuam disponíveis, mas não é possível concluir pagamentos.
- O RustFS local é destinado ao desenvolvimento. Em uma implantação real, configure armazenamento, URLs e credenciais próprios.
- O Compose usa valores padrão para facilitar a primeira inicialização. Substitua segredos e credenciais antes de expor qualquer serviço à internet.
- Não há configuração de deploy de produção versionada neste repositório. Veja [`docs/deploy.md`](docs/deploy.md) para o estado atual e o que falta antes de publicar.
- O autor validou manualmente o fluxo de compra usando o Stripe em ambiente de teste. Os casos automatizados e seus limites estão descritos em [`docs/gateway-validacao.md`](docs/gateway-validacao.md) e [`docs/casos-de-teste.md`](docs/casos-de-teste.md).
- A taxa fixa padrão é R$ 19,90 (`1990` centavos) e pode ser alterada por `SHIPPING_FEE_CENTS` no `.env`.
- A loja não calcula transportadora, prazo por CEP nem rastreio; coleta o endereço e aplica taxa fixa.

## Documentação complementar

- [Desafio técnico recebido](docs/desafio-tecnico.md)
- [Contrato detalhado da API](docs/api-contrato.md)
- [Especificação OpenAPI 3.1](docs/openapi.yaml)
- [Casos de teste e rastreabilidade](docs/casos-de-teste.md)
- [Integração Stripe](docs/gateway-stripe.md)
- [Validação da integração](docs/gateway-validacao.md)
- [Guia de estilo](docs/guia-de-estilo.md)
- [Estado de deploy](docs/deploy.md)
