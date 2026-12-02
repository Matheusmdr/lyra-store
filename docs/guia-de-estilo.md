# Guia de estilo — Lyra Store

A loja usa uma linguagem **Liquid Glass** na vitrine: superfícies translúcidas, reflexo claro, blur e profundidade baixa sobre um fundo frio. O catálogo e as informações dos produtos continuam sendo o foco. O painel administrativo mantém o padrão shadcn/ui, com superfícies sólidas e densidade adequada a tabelas e formulários.

Este guia descreve os valores que existem no código hoje. Os tokens e utilitários estão em [`packages/ui/src/styles/globals.css`](../packages/ui/src/styles/globals.css); ainda há cores de marca aplicadas diretamente nos componentes.

## 00 · Princípios

1. **Material a serviço da leitura.** Blur e transparência diferenciam camadas, mas textos, preços e estados permanecem em superfícies com contraste suficiente.
2. **O glass pertence à vitrine.** Administração, formulários longos e tabelas usam fundos opacos para não competir com os dados.
3. **Profundidade discreta.** Reflexos internos e sombras frias sugerem vidro; evite contornos pesados ou brilho decorativo em cada elemento.
4. **Estado sempre explícito.** Pagamento, estoque e erros são comunicados também por texto/ícone, não só pela cor.
5. **Movimento opcional.** A elevação de cartão é curta e desativada para quem prefere movimento reduzido.

## 01 · Cores e atmosfera

### Tokens globais

| Token CSS | Valor atual | Papel |
| --- | --- | --- |
| `--background` | `oklch(0.985 0.002 255)` | Fundo base claro com leve matiz frio. |
| `--foreground` | `oklch(0.18 0.01 0)` | Texto principal. |
| `--card` | `oklch(1 0 0)` | Superfície sólida. |
| `--primary` | `oklch(0.24 0.01 0)` | Ação primária escura. |
| `--secondary` | `oklch(0.955 0.003 255)` | Superfície secundária. |
| `--muted` | `oklch(0.96 0.003 255)` | Superfície discreta. |
| `--muted-foreground` | `oklch(0.47 0.01 0)` | Texto de apoio. |
| `--destructive` | `oklch(0.56 0.21 24)` | Erros e ações destrutivas. |
| `--border` / `--input` | `oklch(0.91 0.005 255)` | Divisórias e controles. |
| `--ring` | `oklch(0.28 0.01 0 / 0.35)` | Anel de foco. |

### Fundo da vitrine

As classes `.atmospheric-bg` e `.store-atmosphere` usam base `#eef2f7`, dois brilhos radiais azulados e um gradiente vertical entre `#f4f7fa`, `#edf1f6` e `#f5f7fa`. O efeito é fixo durante a rolagem.

O hero também usa tons de marca definidos diretamente em `storefront.tsx`: azul `#315fbd`, realce `#426dca`, azul-marinho `#223653` e texto `#172338`. Como esses valores ainda não são tokens, ao alterar a paleta confira o componente e o CSS global.

O tema implementado é claro (`color-scheme: light`). Não há paleta escura global no momento.

## 02 · Materiais Liquid Glass

| Classe | Aparência atual | Uso indicado |
| --- | --- | --- |
| `.glass` | Branco translúcido em gradiente; borda branca a 78%; blur de 22 px; saturação de 155%; sombra fria leve. | Cards e superfícies comuns da vitrine. |
| `.glass-strong` | Branco mais opaco; borda a 86%; blur de 30 px; saturação de 165%; sombra mais profunda. | Formulários e blocos em destaque. |
| `.glass-subtle` | Fundo branco a 47%; blur de 15 px; saturação de 145%; sombra interna discreta. | Filtros e controles secundários. |
| `.liquid-panel` | Gradiente frio, blur de 32 px, saturação de 170% e sombra larga. | Painel de destaque isolado. |
| `.liquid-tile` | Reflexo radial e gradiente em tons de gelo, sem blur. | Base visual de imagens de produto. |
| `.glass-hover` | Eleva o cartão 3 px e ajusta fundo/sombra em 240 ms. | Elementos clicáveis em desktop. |

As declarações incluem `-webkit-backdrop-filter` como fallback para Safari. Não use `.glass` sobre conteúdo longo ou texto pequeno se o fundo por trás reduzir a leitura.

## 03 · Tipografia e forma

- **Sans:** Geist, carregada em `apps/web/src/app/layout.tsx`; fallback Inter e fontes do sistema.
- **Mono:** Geist Mono; fallback `ui-monospace` e `SFMono-Regular`.
- A escala usa tokens do Tailwind e as classes dos componentes, em vez de uma escala editorial separada.
- `--radius` é `0.875rem`; as variações `sm` a `4xl` são derivadas desse valor.
- O painel administrativo reduz o raio das superfícies de glass para `0.75rem`.

Para preços, quantidades e IDs, prefira números tabulares e mantenha moeda e unidade visíveis. Títulos grandes e texto apertado devem ser usados com moderação: o catálogo precisa continuar fácil de comparar.

## 04 · Componentes e interação

- A vitrine pode combinar glass, `glass-hover` e tiles ilustrados, mantendo preço, disponibilidade e ação de compra dentro da hierarquia do card.
- Checkout e detalhe do pedido usam cards `glass-strong`; mensagens de sucesso, falha e cancelamento também precisam de texto claro.
- O admin usa componentes shadcn/ui e `.admin-shell`; essa classe remove blur, gradientes e elevação das superfícies compartilhadas.
- Controles devem ter estado de foco visível, rótulo associado e feedback textual. Não dependa apenas de hover para revelar uma ação importante.
- A animação usa `240ms ease`; em `prefers-reduced-motion: reduce`, `.glass-hover` não se move nem transiciona.

## 05 · Responsividade e validação visual

As capturas atuais em [`docs/screenshots/`](screenshots/) cobrem a vitrine em desktop e mobile. Elas não documentam todas as páginas ou estados do checkout/admin.

Ao mudar o sistema visual, confira no mínimo: vitrine, card do produto, sacola, checkout, pedido pendente/falhado e painéis de produtos/categorias. Revise em largura estreita e desktop; garanta que reflexos e sombras não escondam foco, texto ou limites entre controles.

## 06 · Limites do sistema atual

- Vários tons de marca são classes Tailwind ou valores hexadecimais dentro de componentes, não tokens compartilhados.
- A paleta global é apenas clara; dark mode não está configurado.
- Existem aliases de fundo atmosférico com a mesma composição. Se a atmosfera mudar, mantenha-os sincronizados ou consolide-os.
- As capturas disponíveis não substituem uma revisão visual de cada rota e estado.

