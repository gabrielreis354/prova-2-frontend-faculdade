# Divisão do trabalho em 3 partes

Seguindo o briefing, a divisão é **por entrypoint, não por tela**. Cada parte tem um planejamento completo no seu próprio arquivo.

| Parte | Integrante | Entrypoints / pasta | Itens da nota | Planejamento |
| --- | --- | --- | --- | --- |
| **1 — Infra e API** | Gabriel Reis Cunha (6325149) | `docker-compose.yml`, `_web.js`, `_command.js`, Models, Services de domínio | 1, 2, 3, 8 (5,0 pts) | [parte-1-gabriel.md](parte-1-gabriel.md) |
| **2 — Assíncrono e servidores** | Sirlande Martins (6325269) | `_worker.js`, `_websocket.js`, `_mcp.js`, Redis, Elasticsearch, Prometheus/Grafana | 4, 5, 6, 7 (3,5 pts) | [parte-2-sirlande.md](parte-2-sirlande.md) |
| **3 — Frontend** | Weslley Lucas (6325226) | `src/resources/` (Vite, React, TS) | 9, 10 (2,0 pts), mais V9 com o websocket | [parte-3-weslley.md](parte-3-weslley.md) |

A Parte 1 vale mais pontos porque é a **fundação**: sem ela no ar, nada sobe. A Parte 2 adapta bastante código que já existe no projeto do curso. A Parte 3 tem o maior volume de arquivos (9 views).

## Fluxo de git (repo do grupo)
- O `main` é protegido por combinação: ninguém commita direto, só via PR.
  - **Exceção:** o commit inicial da estrutura.
- **Branch por tarefa**, com prefixo da parte: `p1/compose-redes`, `p2/sync-elastic-job`, `p3/v1-login`.
- PR para o `main` do repo do grupo. Outro integrante dá uma olhada e faz o merge.
- **Cada um commita com a PRÓPRIA conta do GitHub.** Isso é obrigatório: quem não aparece no histórico perde nota.
  - Conferir antes do primeiro commit: `git config user.name` e `git config user.email` devem estar com os seus dados.
- Conventional Commits: `feat(api): ...`, `feat(worker): ...`, `feat(view): ...`.
- **Nunca commitar** `.env`, `node_modules` ou `src/public/`.

## Contrato entre as partes (combinado no dia 1, não muda sem avisar no grupo)

### Banco (Parte 1 cria; Partes 2 e 3 consomem)

| Tabela | Colunas |
| --- | --- |
| `users` | `id`, `name`, `email` (único), `password` (bcrypt), `picture` (string \| null), `created_at`, `updated_at` |
| `addresses` | `id`, `user_id` → users (1×N), `name`, `district`, `city` |
| `courses` | `id`, `name`, `professor` |
| `course_user` (pivô N×N) | `id`, `user_id`, `course_id`, único (`user_id`, `course_id`) |
| `messages` | `id`, `course_id` (a sala), `user_id`, `text`, `created_at` |

### Services (Parte 1 cria; a Parte 2 reusa e não reescreve regra)

| Service | Funções |
| --- | --- |
| `UserService` | `create(data)`, `findById(id)`, `update(id, data)`, `remove(id)`, `paginate(page, limit)`, sempre sem `password` |
| `CourseService` | `paginate`, `findById`, `create`, `update`, `remove`, `listAll()`, `isEnrolled(userId, courseId)` |
| `EnrollmentService` | `listMine(userId)`, `enroll(userId, courseIds[])`, `unenroll(userId, courseId)` |
| `AddressService` | `listMine(userId)`, `create(userId, data)`, `update(userId, id, data)`, `remove(userId, id)` |
| `SyncElasticJob.dispatch` (Parte 2) | o `createJob` do curso já traz `dispatch(queue, payload)`. A Parte 1 chama `SyncElasticJob.dispatch('sync-elastic', { id })` no create/update/delete de usuário. O `UserElasticService.sync(id)` lê o Postgres e indexa ou apaga |
| `CacheService` (Parte 2) | `remember(key, ttl, fn)` → `{ data, isHit }` e `forget(prefix)`. A Parte 1 usa nas listagens de `/users` e `/courses` |

### Rotas REST (Parte 1; a Parte 3 consome via `/api`)
- **Sem cookie:**
  - `POST /login` com `{email, password}` → `{ token }`;
  - `POST /users` com `{name, email, password}` → `User`.
- **Formato:** respostas paginadas em `{ page, limit, total, next, data }`, sempre sem `password`.
- **Com cookie** `auth_token`:

| Rota | Resposta |
| --- | --- |
| `GET /users?page&limit` | `Paginated<User>` + cabeçalho `X-Cache` |
| `GET /search/users?q&page&limit` | `Paginated<User>` |
| `GET /me` | `User` (com `addresses` e `courses`) |
| `PUT /me` | `User` |
| `DELETE /me` | — (exclui a própria conta e a tira do índice de busca) |
| `POST /me/picture` | multipart, campo `picture` |
| `GET /me/picture` | o arquivo da imagem |
| `GET /me/addresses` | lista de endereços |
| `POST /me/addresses` | endereço criado |
| `PUT /me/addresses/:id` | endereço atualizado |
| `DELETE /me/addresses/:id` | — |
| `GET /courses?page&limit` | `Paginated<Course>` + `X-Cache` |
| `GET /courses/:id`, `POST /courses`, `PUT /courses/:id`, `DELETE /courses/:id` | CRUD de curso |
| `GET /me/courses` | `Course[]` |
| `POST /me/courses` | recebe `{ courseIds: number[] }`, substitui as matrículas e devolve `Course[]` |
| `DELETE /me/courses/:id` | — |

- **Erros:** `{ error: string }`; `401` quando o token está ausente, é inválido ou expirou.

### Filas e Jobs (Parte 2)

| Fila | Job | Payload |
| --- | --- | --- |
| `sync-elastic` | `SyncElasticJob` (renomeado de `SyncUserElasticJob`) | `{ id: number }` |
| `save-message` | `SaveMessageJob` | `{ courseId: number, userId: number, text: string, sentAt: string }` |

### Websocket (Parte 2 no servidor, Parte 3 no cliente)
O cookie `auth_token` vai no handshake. O `userId` vem **sempre** do token.

| Direção | Evento | Payload |
| --- | --- | --- |
| cliente → servidor | `chat:join` | `{ roomId }` (roomId = `courses.id`) |
| cliente → servidor | `chat:message` | `{ roomId, text }` |
| cliente → servidor | `chat:typing` | `{ roomId }` |
| servidor → cliente | `chat:online` | `{ roomId, users: { id, name }[] }` |
| servidor → cliente | `chat:message` | `{ roomId, userId, userName, text, sentAt }` |
| servidor → cliente | `chat:typing` | `{ roomId, userId, userName }` |
| servidor → cliente | `chat:error` | `{ error }` (por exemplo, quando não é matriculado) |

## Cronograma do grupo (hoje é 07/12/2026)

| Dia | Parte 1 (Gabriel) | Parte 2 (Sirlande) | Parte 3 (Weslley) |
| --- | --- | --- | --- |
| **07–08/12** | estrutura, compose, redes, Models/migrations/seed | ler o código do curso (`_worker`, `_websocket`, `_mcp`) e preparar o ambiente | tipos, `_clientApi`, `createCrudApi`, hooks, `Header` |
| **09–10/12** | auth, `/me`, upload, CRUDs, matrícula | `SyncElasticJob` + métrica `jobs_dispatched_total`, busca, `reindex`, cache | V1, V2, V3, V4 |
| **11/12** | apoio à integração e testes com `curl` | websocket (3 Events) + `SaveMessageJob` | V5, V6, V7, V8 |
| **12/12** | `docs/modelo.md` | MCP (3 Tools) + Prometheus/Grafana | V9 (chat) + `tsc --noEmit` limpo |
| **13/12** | README + `docs/arquitetura.md` + teste em clone limpo | provas da Parte 2 no README | Playwright nas 9 views |
| **14/12** | **AULA: os 3 assinam a lista** · correções | correções | correções |
| **15/12** | **PR de entrega até 23:59:59** (Gabriel) | — | — |

## Definição de pronto (vale para as 3 partes)
- Roda no Docker (`docker compose up -d --build`), não só "na minha máquina".
- Segue o padrão do curso:
  - sem `else` / `else if`;
  - só `const`;
  - sem `any`;
  - ESM (`import`/`export`);
  - handlers com nome.
- Regra de negócio fica em `app/Services`, não no Controller, Event, Job ou Tool.
- Teste da tarefa executado e a saída colada no PR do repo do grupo.
