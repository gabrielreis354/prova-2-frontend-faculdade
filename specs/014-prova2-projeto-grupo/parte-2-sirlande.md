# Parte 2 — Assíncrono e servidores (Sirlande Martins · 6325269)

**Itens da nota:** 4 (websocket, Events, worker, Jobs), 5 (Elasticsearch e Redis), 6 (MCP), 7 (observabilidade), num total de **3,5 pts**.
**Entrypoints:** `_worker.js` (Jobs), `_websocket.js` (Events) e `_mcp.js` (Tools), além do Command `reindex`.
**Contrato:** [divisao.md](divisao.md).
- **Depende da Parte 1:** tabelas, `UserService`, `CourseService` (`isEnrolled`) e compose de pé (previsto para 08/12).
- **Quem depende desta parte:** a Parte 3 (eventos do websocket, cabeçalho `X-Cache` e `/search/users`).

> Boa parte já existe no projeto do curso (`src/_worker.js`, `src/_websocket.js`, `src/_mcp.js`, `utils/presence.js`, `UserElasticService`, `metrics.js`). O trabalho é **adaptar ao domínio Faculdade e cumprir cada regra da banca**, não reescrever.

## ✅ Estado atual da `main` (12/12): o que já está pronto para você

A Parte 1 (Gabriel) e a Parte 3 (Weslley) estão na `main`. **Comece com `git pull` na `main` e crie as suas branches a partir dela** (`p2/...`).

**Já existe, é só usar:**
- `CourseService.isEnrolled(userId, courseId)` e `UserService.findById(id)`: use no `chat:join` e para o nome do autor (nunca confie no que o cliente manda).
- `utils/paginate.js` (`readPagination`, `paginate`) para a busca e as listagens.
- `HttpError` + `ErrorMiddleware`: lance `new HttpError(status, mensagem)` no Service e o Controller não precisa de `try/catch`.
- `SyncElasticJob` (renomeado) já é **despachado** no cadastro e na edição de usuário, na fila `sync-elastic`, e o worker já consome.
- Os containers `nodeworkersyncelastic` e `nodeworkersavemessage` já existem no compose, assim como a rota `/api/metrics` bloqueada no Nginx.
- `AuthMiddleware` coloca o dono do token em `request.userId`.

**Ainda é seu (e está quebrado ou faltando de propósito):**

| O que | Onde | Observação |
| --- | --- | --- |
| `GET /search/users` | novo `Users/SearchUserController` + linha em `routes/router.js` (depois do `AuthMiddleware`) | use `UserElasticService.search`, resposta paginada |
| `UserElasticService.toDocument` | `app/Services/UserElasticService.js` | ainda monta `job_title`, `bio`, `city`..., que não existem mais: indexar só `name` e `email` |
| Cache | `ListUserController` e `ListCourseController` + `CacheService` | `X-Cache: HIT/MISS`; invalidar em POST/PUT/DELETE |
| Command `reindex` | `app/Commands/ReindexCommand.js` | despacha um `SyncElasticJob` por usuário, **não indexa direto** |
| Websocket | `_websocket.js` e `app/Events/Chat/*` | JWT no handshake; hoje ainda é o chat antigo (`@ia`, nome livre) |
| `SaveMessageJob` | `app/Jobs/SaveMessageJob.js` | ainda grava `ip`, `name`, `message`, `date`; a tabela agora é `course_id`, `user_id`, `text`, `created_at` |
| Tools do MCP | `app/Tools/*` | trocar pelas 3 do domínio; `UltimasMensagensTool` e `RankingChatTool` usam as colunas antigas |
| Jobs de exemplo | `app/Jobs/ExampleJob.js`, `AskAssistantJob.js`, `app/Services/AssistantService.js` | apagar (Bedrock = custo AWS, fora do escopo) |
| Métricas e Grafana | `utils/metrics.js`, `docker/grafana/provisioning/**` | `cache_requests_total` vira `cache_hits_total` e `cache_misses_total`, mais `jobs_dispatched_total` |

**Como rodar na sua máquina:**
```sh
git pull && cp .env.example .env
sh docker/gerar-segredos.sh               # preenche as senhas e o JWT_SECRET
docker compose up -d --build              # 1ª vez: alguns minutos
docker compose run --rm nodecommand-container node _command.js migrate
docker compose run --rm nodecommand-container node _command.js seed
# http://localhost:8080  ·  login: teste@exemplo.com / 123456
```
- Se a **porta 8080** estiver ocupada, troque `NGINX_WEB_PORT` só no seu `.env`.
- No WSL, o Nodemon pode **não perceber** mudanças em arquivos de `/mnt/c`: se a API ou o worker continuar com o código antigo, rode `docker compose restart <serviço>`.
- Ao terminar de testar: `docker compose down` (libera a memória; o Elasticsearch é pesado).

**Quando terminar, no README da raiz:** apague o bloco "⏳ PENDENTE (Parte 2)" e confira se cada linha da tabela "Como provar cada servidor" funciona com o seu código. Cole as saídas reais no PR.

## Decisões aprovadas (11/12/2026)

| # | Decisão |
| --- | --- |
| D1 | A API mantém uma só conexão com o RabbitMQ, sempre aberta |
| D2 | Criar `DELETE /me`, que também despacha o `SyncElasticJob` (combinar com o Gabriel) |
| D3 | O websocket também expõe `/metrics`, só na `data-network`, para contar o `SaveMessageJob` |
| D4 | Na busca, o Elasticsearch acha os ids e o Postgres traz os dados |
| D5 | `chat:typing` não volta para quem está digitando |
| D6 | Painel do Grafana só com Prometheus: requisições, erros, cache e Jobs |
| D7 | Remover o assistente `@ia` (Bedrock) |
| D8 | 4 PRs em sequência: `p2/elastic-cache`, `p2/websocket`, `p2/mcp`, `p2/observabilidade` |

### Segurança (branch `p2/seguranca`, antes dos 4 PRs)

| # | Medida |
| --- | --- |
| S1 | `.env.example` sem segredos; `docker/gerar-segredos.sh` os gera e o Compose não sobe sem eles |
| S2 | README sem as credenciais dos painéis (fica só o usuário de teste, exigido pelo briefing) |
| S3 | MCP, Grafana, painel do RabbitMQ e HMR só em `127.0.0.1` |
| S4 | Dependências corrigidas com `npm audit fix`, sem `--force` |
| S5 | Limite de tentativas de login por IP, no Nginx |
| S6 | Nginx sem listagem de pastas e com envio máximo de 6 MB (foto de 5 MB + cabeçalhos do formulário) |
| S7 | Cabeçalhos de segurança no Nginx; Nginx e Express não anunciam a versão |

## Preparação · 07–08/12
1. Aceitar o convite de colaboradora no GitHub, clonar `gabrielreis354/prova-2-frontend-faculdade` e configurar `git config user.name` e `user.email` **com a sua conta**.
2. `cp .env.example .env`, preencher e subir com `docker compose up -d --build`.
3. Ler, nesta ordem:
   - `utils/job.js`, `utils/loadJobs.js` e `_worker.js`;
   - `utils/event.js`, `utils/loadEvents.js`, `utils/presence.js` e `_websocket.js`;
   - `utils/tool.js`, `utils/loadTools.js` e `_mcp.js`;
   - `utils/metrics.js` e `docker/prometheus`/`docker/grafana`.

## P2.1 — Worker e `SyncElasticJob` (itens 4 e 5) · 09/12
**Arquivos:** `src/app/Jobs/`, `src/app/Services/UserElasticService.js`, `src/utils/job.js`, `src/utils/metrics.js`.
1. Renomear `SyncUserElasticJob.js` para **`SyncElasticJob.js`** (`name: 'SyncElasticJob'`), com payload `{ id }`. O `handle` só chama `UserElasticService.sync(id)` e loga.
2. **`UserElasticService`:**
   - `sync(id)` lê o usuário no Postgres: se existir, faz `index` com **só `id`, `name` e `email`**; se não existir, `delete`. **Nunca `password`.**
   - `search(q, page, limit)` faz `multi_match` em `name` e `email` com `fuzziness: 'AUTO'` e devolve `{ page, limit, total, next, data }`.
3. **`utils/job.js`:** no `dispatch`, incrementar o contador `jobs_dispatched_total{job}`, criado em `utils/metrics.js`.
4. Remover `ExampleJob` e `AskAssistantJob`, além do `AssistantService` (Bedrock tem **custo AWS** e está fora do escopo).
5. **Combinar com o Gabriel:** o `UserService` chama `SyncElasticJob.dispatch('sync-elastic', { id })` no create, update e delete. **Nenhum Controller indexa direto.**

**Verificar (CA5):**
```sh
docker compose stop nodeworkersyncelastic-container
# criar usuário via POST /api/users → buscar → NÃO aparece
docker compose start nodeworkersyncelastic-container
docker compose logs nodeworkersyncelastic-container | grep SyncElasticJob   # rodou
# buscar de novo → aparece
```

## P2.2 — Busca e `reindex` (item 5) · 09–10/12
1. **`SearchUserController`** (`GET /search/users?q=&page=&limit=`): é fino, chama `UserElasticService.search`. A rota fica atrás do `AuthMiddleware`. Combinar o registro no router com o Gabriel.
2. **`app/Commands/ReindexCommand.js`** (`name: 'reindex'`): lê os ids de `users` e faz um `SyncElasticJob.dispatch('sync-elastic', { id })` por registro. **Ele não indexa direto.**
3. Se o índice não existir, criar com mapeamento simples (`name` text, `email` keyword + text) no `sync` ou num `ensureIndex()` do Service.

**Verificar:**
```sh
docker compose run --rm nodecommand-container node _command.js reindex
curl -s "localhost:8080/api/search/users?q=alcie" --cookie "auth_token=$TOKEN" | jq '.data[].name'   # acha "Alice" (fuzziness)
curl -s "localhost:8080/api/search/users?q=a" --cookie "auth_token=$TOKEN" | jq '.data[0] | has("password")'   # false
```

## P2.3 — Cache Redis (item 5) · 10/12
**Arquivos:** `src/app/Services/CacheService.js`, `src/database/connections/redis.js`, `src/utils/metrics.js`.
1. **`CacheService`:**
   - `remember(key, ttlSeconds, fn)`: faz `GET`; no hit, retorna `{ data, isHit: true }` e incrementa `cache_hits_total`; no miss, executa `fn()`, faz `SET EX ttl` e incrementa `cache_misses_total`;
   - `forget(prefix)`: `SCAN` + `DEL` das chaves `prefix:*`;
   - se o Redis cair, a API **continua** funcionando sem cache (fail-safe, com log).
2. **Chaves:** `users:list:page=1:limit=10` e `courses:list:...`, com TTL de 60 s.
3. **Combinar com o Gabriel:**
   - os Controllers `ListUser` e `ListCourse` usam `remember` e definem `response.set('X-Cache', isHit ? 'HIT' : 'MISS')`;
   - o `UserService` e o `CourseService` chamam `forget('users:list')` e `forget('courses:list')` em POST, PUT e DELETE (inclusive matrícula, se a listagem trouxer contagem).
4. **`metrics.js`:** substituir `cache_requests_total` por `cache_hits_total` e `cache_misses_total`, conforme o briefing.

**Verificar (CA7):**
```sh
curl -si "localhost:8080/api/courses?page=1" --cookie "auth_token=$TOKEN" | grep X-Cache   # MISS
curl -si "localhost:8080/api/courses?page=1" --cookie "auth_token=$TOKEN" | grep X-Cache   # HIT
curl -s -X POST localhost:8080/api/courses --cookie "auth_token=$TOKEN" -H 'Content-Type: application/json' -d '{"name":"Novo","professor":"P"}'
curl -si "localhost:8080/api/courses?page=1" --cookie "auth_token=$TOKEN" | grep X-Cache   # MISS
```

## P2.4 — Websocket e os 3 Events (item 4) · 11/12
**Arquivos:**
- `src/_websocket.js`;
- `src/app/Events/Chat/ChatJoinEvent.js`, `ChatMessageEvent.js` e o novo `ChatTypingEvent.js`;
- `src/utils/presence.js`;
- `src/app/Jobs/SaveMessageJob.js`;
- `src/app/Services/ChatService.js` (novo).

1. **Handshake com JWT do cookie** (`io.use`):
   - lê `socket.handshake.headers.cookie`, extrai `auth_token` e faz `jwt.verify`;
   - grava `socket.data.userId` e `socket.data.userName` (o nome vem do banco via `UserService.findById`, **nunca do payload**);
   - sem token ou com token inválido, `next(new Error('unauthorized'))`.
2. **`chat:join`** (`{ roomId }`):
   - se `CourseService.isEnrolled(socket.data.userId, roomId)` for falso, emite `chat:error` e `return`;
   - caso contrário, `socket.join('room:'+roomId)`, atualiza a presença e faz `notify('chat:online', { roomId, users })`.
3. **`chat:message`** (`{ roomId, text }`):
   - valida o texto (não vazio, máx. 500) e confere que o socket está na sala;
   - `notify('chat:message', { roomId, userId, userName, text, sentAt })`;
   - `SaveMessageJob.dispatch('save-message', { courseId: roomId, userId, text, sentAt })`;
   - **remover:** o `@ia`, o `AskAssistantJob`, o limite por IP e o `payload.name`.
4. **`chat:typing`** (`{ roomId }`): efêmero, só `notify('chat:typing', { roomId, userId, userName })`.
5. **Entrega por sala:** a fila dinâmica de cada servidor recebe a cópia do exchange `notifications` e faz `io.to('room:'+roomId).emit(...)`. **O Event não entrega na tela.**
6. **`SaveMessageJob`:** só chama `ChatService.save({ courseId, userId, text, sentAt })`.
7. **`ChatService`:** `save(...)` e `latest(courseId, limit = 20)`, este último com o nome do autor e sem `password`.

**Verificar (CA6):** junto com o Weslley, na V9, ou com um script `node` + `socket.io-client`:
- duas abas logadas no mesmo curso: a mensagem e "digitando…" aparecem nas duas;
- `docker compose logs nodeworkersavemessage-container | grep SaveMessageJob`;
- um usuário **não** matriculado recebe `chat:error` no join;
- conexão sem cookie é recusada (`connect_error: unauthorized`).

## P2.5 — Servidor MCP com 3 Tools (item 6) · 12/12
**Arquivos:** `src/app/Tools/`, `src/_mcp.js`.
1. **Remover:** `ListarTarefasTool`, `PesquisarWikipediaTool`, `RankingChatTool` (ou adaptar, se quiser uma 4ª) e `ListarUsuariosTool`, se for substituída.
2. **Criar** (nome em `snake_case`, argumentos com zod `.describe()`):

| Tool | Argumentos | Service | Quando usar / quando não usar (descrição) |
| --- | --- | --- | --- |
| `buscar_usuarios` | `termo`, `limite?` | `UserElasticService.search` | "Use para achar alunos por nome ou e-mail aproximado. Não use para listar cursos ou mensagens." |
| `listar_cursos` | `pagina?`, `limite?` | `CourseService.paginate` | "Use para ver os cursos e seus professores. Não use para achar pessoas." |
| `ultimas_mensagens_da_sala` | `cursoId`, `limite?` | `ChatService.latest` | "Use para resumir o que foi dito na sala de um curso. Não use para buscar alunos." |

3. **Nenhuma Tool devolve `password`.**
4. **Compose:** `nodemcp` nas duas redes. Ele precisa de `ELASTIC_HOST` no `environment` porque `buscar_usuarios` usa o Elasticsearch (combinar com o Gabriel).

**Verificar (CA8)** (guardar para o README):
```sh
curl -s -X POST localhost:3003/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
curl -s -X POST localhost:3003/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"listar_cursos","arguments":{}}}'
```
- Se o servidor exigir `initialize` antes das outras chamadas, seguir o fluxo do TF 12.
- **Prova com IA:** `claude mcp add --transport http faculdade http://localhost:3003/mcp`, depois perguntar "quais alunos se chamam parecido com Alcie?" e colar o print/saída no README.

## P2.6 — Observabilidade (item 7) · 12/12
**Arquivos:**
- `src/utils/metrics.js`;
- `src/app/Http/Middlewares/MetricsMiddleware.js`;
- `src/app/Http/Controllers/MetricsController.js`;
- `docker/prometheus/prometheus.yml`;
- `docker/grafana/provisioning/**`;
- `docker/nginx/default.conf.template`.

1. **`MetricsMiddleware`:** mede `method`, `route` (rota do Express, **não** a URL crua, para não explodir os rótulos) e `status`.
2. **Métricas:** `http_request_duration_seconds` (já existe), `cache_hits_total`, `cache_misses_total` e `jobs_dispatched_total{job}`.
3. **Bloquear `/metrics` para o navegador:** no Nginx, `location = /api/metrics { return 404; }`. O Prometheus coleta direto em `nodeweb_host:3000/metrics` pela `data-network`.
4. **Prometheus:** sem `ports:`, com o `scrape_config` apontando para `nodeweb_host:3000`.
5. **Grafana:** o painel `faculdade.json`, provisionado, com:
   - RPS por rota: `sum by (route) (rate(http_request_duration_seconds_count[1m]))`;
   - taxa de erro: `sum(rate(http_request_duration_seconds_count{status=~"4..|5.."}[1m])) / sum(rate(http_request_duration_seconds_count[1m]))`;
   - hit rate do cache: `sum(rate(cache_hits_total[5m])) / (sum(rate(cache_hits_total[5m])) + sum(rate(cache_misses_total[5m])))`;
   - jobs despachados por Job.
   - Remover o datasource e os painéis do Postgres/chat da aula, se não forem usados.

**Verificar (CA9):**
```sh
curl -si localhost:8080/api/metrics | head -1     # 404
docker compose exec prometheus-container wget -qO- nodeweb_host:3000/metrics | grep cache_hits_total
# gerar tráfego (loop de curl), abrir http://localhost:3002 → painel com gráficos
```

## Checklist de pronto da Parte 2
- [x] Dois workers, um por fila (`sync-elastic` e `save-message`), com logs mostrando os Jobs.
- [x] O índice só é escrito pelo `SyncElasticJob`; `reindex` despacha Jobs; sem worker, não atualiza.
- [x] `/search/users` com `fuzziness`, paginado e sem `password`.
- [x] Cache-aside com TTL em `/users` e `/courses`, invalidação e `X-Cache` HIT/MISS.
- [x] Websocket recusa sem JWT; `userId` vem do token; só matriculado entra; 3 Events em 3 arquivos.
- [x] `chat:message` não grava no banco: quem grava é o `SaveMessageJob`.
- [x] MCP com 3 Tools, boas `description`s, reusando os Services e sem `password`.
- [x] `/metrics` com 404 no navegador; Prometheus coletando; painel do Grafana com tráfego.
- [x] Saídas dos testes entregues ao Gabriel para o README.
