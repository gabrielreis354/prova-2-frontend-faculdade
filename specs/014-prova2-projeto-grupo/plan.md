# PLAN: Prova 2 — Projeto em Grupo (Faculdade)

Spec aprovada: `spec.md` (07/12/2026). Domínio: **Faculdade**.

**Grupo:**

| # | Nome | RA | Papel |
| --- | --- | --- | --- |
| 1 | Gabriel Reis Cunha | 6325149 | abre o PR |
| 2 | Sirlande Martins | 6325269 | |
| 3 | Weslley Lucas | 6325226 | |

## 1. Estratégia: partir do repositório do professor e não do zero
O repo da aula (`luan-tavares/unifaat-2026-frontend`, em `c32babb`) já traz quase toda a infraestrutura que a prova cobra:
- os 5 entrypoints, as fábricas e os loaders (`src/utils`);
- o chat (Events + `SaveMessageJob`) e o `SyncUserElasticJob`;
- cache Redis, `MetricsMiddleware`/`metrics.js`, Prometheus/Grafana provisionado;
- o MCP com Tools, o Nginx com o prefixo `/api/`;
- o Vite compilando para o `public-volume`, o `useAxios` e o `_clientApi`.

Do **projeto DW** (`aula_akasa/unifaat-2026-dw-project`) vêm os Models e migrations de `Address`, `Course` e `CourseUser`.

O repositório do grupo nasce de uma **cópia de arquivos** (sem fork e sem histórico git do professor). Depois disso, **poda** do que é só da aula e **adição** do domínio Faculdade.

**Layout:** mantém o desenho do curso (infraestrutura na raiz, código Node + `resources/` em `src/`). Os Dockerfiles já dependem de `src/`, e o briefing diz "segue o desenho do projeto do curso".

## 2. Repositório e local
- **GitHub:** `gabrielreis354/prova-2-frontend-faculdade`, **público**, com Sirlande e Weslley como colaboradores.
- **Pasta local:** `/mnt/c/Users/gabri/unifaat_4sem/projetos_ale/prova-2-frontend-faculdade`, fora do repo da aula.
- **PR:** feito de um clone limpo do fork, numa pasta separada (`.../prova-2-entrega`), na branch `6325149-prova-2`.

## 3. Arquitetura (containers × redes)

| Container | Comando | edge | data | ports |
| --- | --- | --- | --- | --- |
| nginx | — | ✔ | | 8080 |
| nodevitecompiler | `vite build --watch` → `public-volume` | ✔* | | |
| nodevitehmr | `vite` (HMR, dev) | ✔ | | 5172 (justificada no README) |
| nodeweb | `_web.js` | ✔ | ✔ | |
| nodewebsocket | `_websocket.js --exchange notifications` | ✔ | ✔ | |
| nodemcp | `_mcp.js --transport http` | ✔ | ✔ | 3003 |
| nodeworkersyncelastic | `_worker.js --queue sync-elastic` | | ✔ | |
| nodeworkersavemessage | `_worker.js --queue save-message` | | ✔ | |
| nodecommand | `_command.js` (efêmero) | | ✔ | |
| postgres / elasticsearch / redis | — | | ✔ | **nenhuma** |
| rabbitmq | — | | ✔ | 15672 (só o painel) |
| prometheus | — | | ✔ | **nenhuma** |
| grafana | — | ✔ | ✔ | 3002 |

\* O briefing quer o compilador do Vite **fora das duas redes**. O `npm install` acontece no build da imagem, então em runtime a rede não é necessária. Vai como `network_mode: none`, com teste.

**Mudanças em relação ao compose do professor:**
- **Tirar portas:**
  - Postgres;
  - Redis;
  - Prometheus;
  - RabbitMQ 5672.
- **Remover containers:**
  - `nodeworkerassistant`;
  - o worker genérico.
- **Ajustar containers:**
  - `nodemcp` passa a ficar nas duas redes;
  - criar o `nodeworkersyncelastic`;
  - retirar o `./aulas` do Nginx.

## 4. Backend (src/)

**Models e migrations**
- `User` (com `picture`) e `Message` já existem.
- Entram `Address` (com `user_id`, 1×N) e `Course`, além da pivô `CourseUser`.
- `relations.js` ganha `hasMany`/`belongsToMany`.
- `Message` ganha `course_id` (a sala).
- Saem `Task` e as migrations dela.

**Services (regra de negócio compartilhada)**

| Service | Responsabilidade |
| --- | --- |
| `UserService` | criar com bcrypt, me, update, lista paginada sem `password` |
| `AddressService` | CRUD restrito ao dono |
| `CourseService` | CRUD, paginação, `isEnrolled(userId, courseId)` |
| `EnrollmentService` | associar e desassociar |
| `UserElasticService` | já existe: index, delete, search com `fuzziness` |
| `CacheService` | get/set com TTL, invalidação por prefixo, contadores de métrica |
| `ChatService` | salvar mensagem, últimas mensagens da sala |
| `Job.dispatch` (já existe no `createJob`) | publica na fila; `utils/job.js` passa a incrementar `jobs_dispatched_total` |

**Rotas (todas atrás de `ParseCookies` + um `AuthMiddleware`, exceto `POST /login` e `POST /users`)**

| Grupo | Rotas |
| --- | --- |
| Público | `POST /login`, `POST /users` |
| Usuários | `GET /users?page&limit` (cache), `GET /search/users?q=` |
| Perfil | `GET /me`, `PUT /me` |
| Imagem | `POST /me/picture`, `GET /me/picture` |
| Endereços | `GET`, `POST`, `PUT` e `DELETE` em `/me/addresses` |
| Cursos | `GET /courses` (cache), `GET /courses/:id`, `POST`, `PUT /courses/:id`, `DELETE /courses/:id` |
| Matrícula | `GET /me/courses`, `POST /me/courses` (array de ids), `DELETE /me/courses/:id` |
| Métricas | `GET /metrics`, bloqueado no Nginx (`location = /api/metrics { return 404; }`) e lido pelo Prometheus direto no `nodeweb_host:3000` |

**Unidades**
- **Events:**
  - `ChatJoinEvent` usa `CourseService.isEnrolled`;
  - `ChatMessageEvent` despacha o `SaveMessageJob`;
  - **novo:** `ChatTypingEvent`.
- **Jobs:** `SaveMessageJob` e `SyncElasticJob`, este último despachado pelo `UserService` em create, update e delete.
- **Commands:**
  - `migrate` e `seed` (cursos, endereços, matrículas, `teste@exemplo.com`/`123456`);
  - **novo:** `reindex`, que despacha Jobs.
- **Tools:**
  - `buscar_usuarios` (via `UserElasticService`);
  - `listar_cursos` (via `CourseService`);
  - `ultimas_mensagens_da_sala` (via `ChatService`);
  - sai a da Wikipedia.

**Observabilidade:** contadores `cache_hits_total`, `cache_misses_total` e `jobs_dispatched_total` no `utils/metrics.js`. O painel do Grafana ganha RPS por rota, taxa 4xx/5xx e hit rate.

## 5. Frontend (src/resources)

**Tipos e API**
- **Tipos** (`types/models.ts`): `User`, `Address`, `Course`, `Message` e os derivados `UserCreate`, `UserUpdate`, `AddressCreate`, `CourseCreate`, além de `Paginated<T>`.
- **Socket** (`types/chat.ts`): `ClientToServerEvents` e `ServerToClientEvents` cobrindo os 3 Events.
- **API:**
  - `_clientApi.ts` com `baseURL /api`, `withCredentials` e um interceptor de 401 que apaga o cookie e redireciona;
  - `createCrudApi<T, TCreate>` (a peça genérica própria);
  - uma função por rota.
- **Hooks:** `useAxios<T>` (já existe), `useDebounce<T>` e `useAuthGuard`.

**Páginas Vite (uma entrada `.html` cada):**
- `login` (V1);
- `users` (V2, com o selo HIT/MISS);
- `profile` (V3);
- `picture` (V4);
- `addresses` (V5);
- `courses` (V6);
- `enrollment` (V7);
- `search` (V8);
- `chat` (V9).

**Comuns a todas:** `Header` com botão de sair e os componentes `Loading`, `ErrorMessage` e `Pagination`.

**Poda:** `tasks`, `counter`, `hooks`, `refs`, os listeners/render da aula e as views EJS que não forem mais usadas.

## 6. Decisões e trade-offs
- **Cópia do repo do professor, não reescrita:** é a referência oficial, acelera e reduz risco. Custo: podar com cuidado o que sobra da aula.
- **`/metrics` bloqueado no Nginx em vez de outra porta:** é a solução mais simples que satisfaz "inalcançável pelo navegador". O Prometheus coleta pela `data-network`.
- **Elasticsearch só para `users`:** é o mínimo pedido (YAGNI).
- **Commits do grupo:** eu faço os commits do Gabriel. Sirlande e Weslley precisam commitar com as próprias contas (sugestão: cada um pega um pedaço — README, diagrama, uma view). **Isso depende deles.**

## 7. Verificação
Cada fase termina com a execução real:
- `docker compose up`, `curl` e logs;
- `tsc --noEmit`;
- navegador via Playwright.

O fechamento é um clone limpo seguindo só o README (CA1 a CA15).

**Custo:** tudo roda localmente, **sem AWS**. Depois de cada sessão de teste, `docker compose down` para liberar a RAM do WSL.
