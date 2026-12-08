# TASKS: Prova 2 (Faculdade)

Ordem baseada na seção 11 do briefing. Cada task termina com uma verificação real. ⚠️ = ação externa, que só faço com a sua confirmação.

## Fase 0 — Repositório
- [ ] **T01** Criar a pasta `prova-2-frontend-faculdade` com `git init` e branch `main`. Copiar do repo da aula (`main@c32babb`):
  - `docker/`, `docker-compose.yml`, `src/`, `.env.example`, `.gitignore`, `package.json`;
  - **sem** `aulas/`, `documentos/`, `assets/` ou `index.html`.
  - Copiar também as specs para `specs/`.
  - **Verificar:** `git status` sem `.env`, `node_modules` ou `public/`.
- [ ] **T02** ⚠️ Criar no GitHub o repo **público** `gabrielreis354/prova-2-frontend-faculdade`, fazer o primeiro push e convidar Sirlande e Weslley.
  - **Preciso dos usuários do GitHub deles.**

## Fase 1 — Infraestrutura (itens 1 e 2)
- [ ] **T03** Compose:
  - tirar as portas de Postgres, Redis, Prometheus e RabbitMQ 5672;
  - remover `nodeworkerassistant` e o worker genérico;
  - criar o `nodeworkersyncelastic`;
  - colocar o `nodemcp` nas duas redes e o compilador do Vite sem rede;
  - retirar `./aulas` do Nginx.
- [ ] **T04** `.env.example` completo, com segredos só como placeholders.
  - **Verificar:** `docker compose config` sem erro.
  - **Verificar:** `up -d --build` com todos `Up`.
  - **Verificar:** os 4 testes de rede da 7.1.
  - **Verificar:** `down -v` seguido de `up` recria o site.

## Fase 2 — Modelo e API (item 8)
- [ ] **T05** Models e migrations:
  - entram `Address`, `Course` e `CourseUser`, e `Message` ganha `course_id`;
  - sai `Task`;
  - `relations.js` atualizado.
  - **Verificar:** `migrate` cria todas as tabelas.
- [ ] **T06** `seed` com cursos, endereços, matrículas e o usuário `teste@exemplo.com`/`123456` (bcrypt).
- [ ] **T07** `UserService`, `POST /users` público, `POST /login` (bcrypt + JWT com expiração) e um único `AuthMiddleware` com 401 distinto para ausente, inválido e expirado.
  - **Verificar:** com `curl`.
- [ ] **T08** `GET`/`PUT /me`, `POST`/`GET /me/picture` (validação de extensão) e CRUD de `/me/addresses`.
  - **Verificar:** um id enviado no corpo é ignorado.
- [ ] **T09** CRUD de `/courses` com paginação e `GET`/`POST`/`DELETE` de `/me/courses`.
  - **Verificar:** com `curl`.

## Fase 3 — Fila, busca e cache (itens 4 e 5)
- [ ] **T10** `JobDispatcher` + `SyncElasticJob` (fila `sync-elastic`), despachado pelo `UserService` em create, update e delete. Command `reindex`.
  - **Verificar (CA5):** com o worker parado, a busca não atualiza; ao subir o worker, atualiza.
- [ ] **T11** `GET /search/users?q=` com `fuzziness` e resposta paginada, sem `password`.
- [ ] **T12** `CacheService`: cache-aside com TTL em `/users` e `/courses`, invalidação e `X-Cache`.
  - **Verificar (CA7):** `MISS` → `HIT` → `MISS` após um POST.

## Fase 4 — Websocket (item 4)
- [ ] **T13** Sala = curso:
  - `chat:join` confere `isEnrolled`;
  - `chat:message` despacha o `SaveMessageJob`;
  - novo `ChatTypingEvent`;
  - JWT lido do cookie no handshake.
  - **Verificar (CA6):** com um cliente Socket.IO de teste e os logs do worker.

## Fase 5 — MCP e observabilidade (itens 6 e 7)
- [ ] **T14** Tools `buscar_usuarios`, `listar_cursos` e `ultimas_mensagens_da_sala`, reusando os Services; remover as outras.
  - **Verificar (CA8):** `tools/list` e `tools/call` via `curl`.
- [ ] **T15** Métricas `cache_hits_total`, `cache_misses_total` e `jobs_dispatched_total`. `/metrics` bloqueado no Nginx. Painel do Grafana com RPS, 4xx/5xx e hit rate.
  - **Verificar (CA9).**

## Fase 6 — Frontend (itens 9 e 10)
- [ ] **T16** Base:
  - tipos dos models, `Paginated<T>` e tipos do socket;
  - `_clientApi` com interceptor de 401;
  - `createCrudApi`, `useDebounce` e `useAuthGuard`;
  - `Header`, `Loading`, `ErrorMessage` e `Pagination`;
  - entradas do Vite;
  - poda das páginas da aula.
- [ ] **T17** V1 login/cadastro, V2 lista com o selo do cache e V3 perfil.
- [ ] **T18** V4 upload com preview, V5 endereços e V6 cursos.
- [ ] **T19** V7 matrícula N×N, V8 busca com debounce e V9 chat.
- [ ] **T20** **Verificar:**
  - `tsc --noEmit` sem erros;
  - o grep de `any`, `require`, `else` e `var` vazio;
  - Playwright passando pelas 9 views (CA11 a CA13).

## Fase 7 — Documentação e entrega
- [ ] **T21** `docs/modelo.md` (erDiagram) e `docs/arquitetura.md` (Mermaid, batendo com o compose).
- [ ] **T22** `README.md` no template da prova, com os outputs reais dos testes colados.
- [ ] **T23** Teste final num clone limpo, seguindo só o README (CA1 a CA14). Depois, `docker compose down`.
- [ ] **T24** 👥 Sirlande e Weslley fazem commits próprios no repo do grupo. **Depende deles.**
- [ ] **T25** ⚠️ PR de entrega:
  - clone do fork numa pasta separada e branch `6325149-prova-2`;
  - criar `6325149-prova-2/entrega.md`;
  - push e `gh pr create` com o título `PROVA-2 · 6325149 · Gabriel Reis Cunha` (CA15).
- [ ] **T26** Lembrete: **presença de todos em 14/12/2026** e PR aberto antes de 15/12/2026 às 23:59:59.
