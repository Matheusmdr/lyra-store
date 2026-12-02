# Deploy — Lyra Store

Este repositório contém Dockerfiles para web e servidor e um `docker-compose.yml` para desenvolvimento local. Não foi encontrada configuração versionada de ambiente de produção: não há compose de produção, proxy HTTPS, pipeline de publicação ou domínio documentado. Portanto, este guia registra o estado do projeto e os requisitos para um deploy futuro; não é um runbook de produção executável.

## Arquitetura disponível hoje

```text
Desenvolvimento local:
Navegador → web (:3001) → server (:3000) → PostgreSQL (:5432)
                                      └→ RustFS (:9000; console :9001)
```

O Compose usa healthchecks para PostgreSQL, API e web. O servidor aplica migrations antes de iniciar; a API cria o seed inicial se não houver produtos. O web só inicia quando o servidor informa estado saudável.

Subida local:

```bash
cp .env.example .env
docker compose up -d --build
docker compose ps
docker compose logs -f server web
```

No Windows PowerShell, use `Copy-Item .env.example .env`. Em caso de `server unhealthy`, confira primeiro logs do servidor e do PostgreSQL e teste `http://localhost:3000/health`; esse endpoint verifica a conexão com o banco. O guia de variáveis e serviços está no [README](../README.md#executar-com-docker).

## Componentes de produção ainda necessários

Antes de expor uma instalação publicamente, decidir e configurar:

1. Hospedagem, domínio e proxy reverso com HTTPS.
2. Segredos próprios para Better Auth, banco, Stripe e storage; valores padrão do Compose não são credenciais de produção.
3. PostgreSQL persistente com estratégia de backup e recuperação.
4. Bucket S3 para imagens públicas, com política de leitura adequada.
5. URL pública do web/API, CORS e webhook Stripe no ambiente correspondente.
6. Bucket privado adicional só é necessário para servir downloads de pedidos digitais antigos já pagos.
7. Monitoramento, logs, política de atualização e procedimento de rollback.
8. Pipeline de build e publicação de imagens; migrations precisam ser aplicadas com controle antes de receber tráfego.

O enunciado do desafio considera deploy um diferencial, não requisito mínimo. Este repositório não afirma que qualquer ambiente de produção foi implantado ou medido.

