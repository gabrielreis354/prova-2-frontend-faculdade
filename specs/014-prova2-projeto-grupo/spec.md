# SPEC: Prova 2 — Projeto em Grupo (Frontend UNIFAAT 2026.2)

> Fonte autoritativa: `aulas/prova-2/README.md` e `aulas/prova-2/briefing.md` (upstream `c32babb`).
> Esta spec vive aqui provisoriamente; ao criar o repositório do grupo, ela é copiada para `specs/` de lá.

## 1. Objetivo
Entregar, num **repositório novo, público e que não seja fork**, o sistema completo da Prova 2. A base é a API REST do DW, que vira uma **arquitetura de 5 entrypoints** (web, websocket, worker, command, mcp) com Postgres, RabbitMQ, Elasticsearch, Redis, Prometheus/Grafana e um frontend React + TS compilado pelo Vite dentro do Docker. A entrega é recebida por um PR com o `entrega.md` no repositório do professor.

## 2. Contexto / Motivação
- A prova vale a nota do 2º bimestre (10 itens, 10,0 pontos; 8,0 em servidores/arquitetura/API e 2,0 em tipagem/views).
- Já temos quase todas as peças prontas, mas espalhadas:
  - **API do DW** (`aula_akasa/unifaat-2026-dw-project`): users, addresses (1×N), courses (N×N com `course_user`), login JWT, upload de foto, worker com RabbitMQ.
  - **Projeto do curso + TFs 08–12** (este repo, `src/`): entrypoints, fábricas/loaders, chat por websocket, cache Redis, observabilidade, Nginx e MCP.
- O trabalho é **juntar e adaptar** num repositório novo, cada peça no seu lugar, cumprindo cada critério da banca.

**Prazos (inegociáveis):**
- **14/12/2026:** presença de todos na aula (assinar a lista).
- **15/12/2026 às 23:59:59:** último commit e PR aberto até esse horário.

## 3. Escopo

### Dentro do escopo
- **Domínio proposto: "Faculdade" (o do DW)**, para aproveitar o máximo da API existente:
  - entidades `User`, `Address` (1×N com User) e `Course`;
  - N×N `User ↔ Course` com pivô `course_user`;
  - imagem: `picture` do User;
  - sala do chat: um `Course` (só entram os matriculados);
  - índice Elasticsearch: `users` (`name`, `email`).
- Repositório do grupo com a estrutura da seção 9.1 do briefing, README no template e os diagramas `docs/modelo.md` e `docs/arquitetura.md`.
- Os 10 itens da nota (seção 4 abaixo).
- PR de entrega: branch `RA-prova-2`, pasta `RA-prova-2/entrega.md`, aberto pelo integrante 1.

### Fora do escopo (NÃO fazer)
- Nada além do que o briefing pede: sem métrica extra, sem view extra, sem deploy em cloud (**nenhum recurso AWS**).
- Mexer no Nginx do curso além de copiá-lo (ele não é avaliado).
- Colocar o projeto dentro do PR ou trabalhar dentro do fork da aula.

## 4. Requisitos funcionais (agrupados pelos itens da nota)

**RF1 — Docker e entrega (item 1)**
- `docker compose up -d --build` sobe tudo, sem passo escondido.
- O container do Vite escreve no `public-volume` e o Nginx lê esse volume (`:ro`).
- Volumes nomeados, segredos só no `.env`, `.env.example` versionado.

**RF2 — Redes (item 2)**
- Redes `edge-network` e `data-network` montadas conforme a tabela 7.1.
- Postgres, RabbitMQ, Elasticsearch e Redis ficam só na `data-network` e sem `ports:`.
- Portas publicadas só em Nginx (8080), MCP, Grafana e painel do RabbitMQ (este com justificativa).

**RF3 — Entrypoints (item 3)**
- `_web.js` (Controllers), `_websocket.js` (Events), `_worker.js --queue=` (Jobs), `_command.js` (Commands) e `_mcp.js` (Tools).
- Fábricas `createEvent`/`createJob`/`createTool` e loaders que varrem as pastas.
- Regra de negócio em `app/Services`, compartilhada entre as unidades.

**RF4 — Websocket e worker (item 4)**
- **Events:**
  - `chat:join` confere a N×N pelo Service;
  - `chat:message` publica no exchange e despacha o `SaveMessageJob`;
  - `chat:typing` é efêmero.
- JWT lido do cookie no handshake; `userId` sempre vem do token.
- Exchange fanout com fila dinâmica por servidor websocket.
- **Jobs:** `SaveMessageJob` (fila `save-message`) e `SyncElasticJob` (fila `sync-elastic`), um container worker por fila.

**RF5 — Elasticsearch e Redis (item 5)**
- Elasticsearch:
  - índice `users` sem `password`, sincronizado só pelo `SyncElasticJob`;
  - `GET /search/users?q=` com `multi_match` e `fuzziness`, resposta paginada;
  - Command `reindex` despacha Jobs.
- Redis: cache-aside com TTL em **2 listagens** (`/users`, `/courses`), invalidação em POST/PUT/DELETE e cabeçalho `X-Cache: HIT|MISS`.

**RF6 — MCP (item 6)**
- `_mcp.js` em container próprio, com no mínimo 3 Tools em `snake_case` e `description` boa:
  - `buscar_usuarios`;
  - `listar_cursos`;
  - `ultimas_mensagens_da_sala`.
- As Tools reusam os Services e nunca devolvem `password`.

**RF7 — Observabilidade (item 7)**
- `prom-client` com middleware de métricas (método, rota, status).
- Métricas próprias `cache_hits_total`, `cache_misses_total` e `jobs_dispatched_total`.
- `/metrics` inalcançável pelo navegador.
- Prometheus faz pull pela `data-network`.
- Grafana com painel provisionado por arquivo: RPS por rota, taxa de 4xx/5xx e hit rate do cache.

**RF8 — API (item 8)**
- **Login e cadastro:** `POST /login` (bcrypt.compare, JWT com expiração) e `POST /users` público com bcrypt.
- **Cookie e autenticação:**
  - JWT no cookie `auth_token` (`SameSite=Strict`, `max-age` igual ao do JWT);
  - `ParseCookiesMiddleware` + um único `AuthMiddleware`, com 401 distinto para token ausente, inválido e expirado.
- **API Contextual:**
  - `GET/PUT /me` e CRUD `/me/addresses`;
  - `POST /me/courses` e `DELETE /me/courses/:id`;
  - nenhum id de usuário vem do cliente.
- **Imagem:**
  - CRUD completo de `courses`;
  - upload `multipart` com extensão validada, mais uma rota que devolve a imagem.
- **Listagens:** paginação `{page, limit, total, next, data}`, sem `password` nas respostas.
- **Commands:** `migrate` (inclui pivô e mensagens) e `seed` (inclui N×N e usuário de teste).

**RF9 — Tipagem (item 9)**
- `strict: true`, `tsc --noEmit` sem erro e zero `any`.
- Tipos `User`, `Address`, `Course` e `Message`, com derivados via `Omit`/`Pick`/`Partial`.
- Funções de `resources/js/api/` tipadas na entrada e na saída.
- Generics: `Paginated<T>`, `useAxios<T>` e uma peça genérica própria (`createCrudApi<T, TCreate>`).
- Socket tipado com `ClientToServerEvents` e `ServerToClientEvents`.

**RF10 — Views e ESM (item 10)**
- As 9 views (V1 login/cadastro … V9 chat), com:
  - 3 estados (carregando, erro, sucesso);
  - um único cliente Axios com `withCredentials`;
  - 401 apaga o cookie e volta ao login;
  - `Header` com botão de sair.
- Fontes de `resources/` em ESM, sem `require`.
- Padrão do curso: sem `else`, só `const`, booleanos `isXxx`.
- Vite com `root: 'resources'`, uma entrada por view, modo build e modo HMR.

## 5. Requisitos não-funcionais / Restrições
- **Stack obrigatória:** Node/Express ESM, Sequelize + Postgres, RabbitMQ, Socket.IO, Elasticsearch, Redis, prom-client, Prometheus, Grafana, React + TS + Vite e Nginx do curso.
- **Padrão de código do curso:**
  - sem `else` / `else if`;
  - só `const`;
  - nada de `any`;
  - handlers com nome;
  - SOLID/KISS/YAGNI.
- **Repositório:**
  - público e novo (não é fork);
  - commits de **todos** os integrantes;
  - `.env`, `node_modules` e `public/` fora do git.
- **README:** tem que funcionar numa máquina limpa, do zero.
- **Recursos de máquina:** Elasticsearch + todo o stack rodando localmente no WSL. Limitar o heap do Elasticsearch (`ES_JAVA_OPTS=-Xms512m -Xmx512m`).

## 6. Critérios de aceitação (verificáveis)
- [ ] **CA1:** num clone limpo, `cp .env.example .env && docker compose up -d --build` deixa todos os containers `Up`, nenhum em `restarting`.
- [ ] **CA2:** `migrate`, `seed` e `reindex` rodam sem erro, e o login do usuário de teste funciona em `http://localhost:8080`.
- [ ] **CA3:** `docker compose down -v && docker compose up -d --build` recria o site sozinho (`public-volume`).
- [ ] **CA4 (os 4 testes da 7.1):**
  - `docker network inspect` bate com a tabela;
  - `nc -zv localhost 5432/9200/6379` recusa no host;
  - `nc` de dentro do Nginx falha;
  - `nc` de dentro do `nodeweb` conecta.
- [ ] **CA5:** criar um usuário com o worker `sync-elastic` parado não aparece na busca; ao subir o worker, passa a aparecer (os logs mostram o `SyncElasticJob`).
- [ ] **CA6:** chat com duas abas logadas na mesma sala:
  - mensagem e "digitando…" aparecem nas duas;
  - a mensagem é gravada pelo `SaveMessageJob` (log);
  - usuário não matriculado é recusado no `chat:join`;
  - conexão sem cookie é recusada.
- [ ] **CA7:** `curl -i` na listagem duas vezes retorna `X-Cache: MISS` e depois `HIT`; após um POST, volta `MISS`.
- [ ] **CA8:** o `tools/list` do MCP mostra 3 ou mais Tools, um `tools/call` funciona e nenhuma resposta contém `password`.
- [ ] **CA9:** o painel do Grafana mostra tráfego, e `/metrics` via `localhost:8080` não responde.
- [ ] **CA10:** `/me` ignora qualquer id enviado pelo cliente. Token ausente, inválido e expirado retornam 401 com mensagens distintas.
- [ ] **CA11:** `npx tsc --noEmit` sai com 0 erros e `grep -rn "any" resources/js` não acha nenhum `: any` nem `as any`.
- [ ] **CA12:** as 9 views funcionam no navegador, com os 3 estados visíveis, e um 401 leva de volta ao login.
- [ ] **CA13:** `grep -rnE "require\(|module\.exports|\belse\b|\bvar\b"` nos fontes não retorna nada.
- [ ] **CA14:** os diagramas de `docs/` batem com o `docker-compose.yml`.
- [ ] **CA15:** PR aberto em `luan-tavares:main ← <usuário>:RA-prova-2`, só com `RA-prova-2/entrega.md` e o link do **repo do grupo**, antes de 15/12/2026 às 23:59:59.

## 7. Riscos e questões em aberto
- **Q1 (decisão):** manter o domínio "Faculdade" do DW (recomendado, porque reaproveita quase toda a API) ou escolher outro tema?
- **Q2 (decisão):** quem são os integrantes (nomes, RAs, usuários do GitHub)? Quem é o integrante 1, que abre o PR? Grupo solo?
- **Q3 (decisão):** nome do repositório do grupo (sugestão: `prova-2-frontend-faculdade`) e em qual conta GitHub ele fica.
- **R1:** commits de todos os integrantes são obrigatórios. Os colegas precisam commitar com as próprias contas; eu não consigo fazer isso por eles.
- **R2:** consumo de RAM (Elasticsearch + 14 containers no WSL). Mitigação: heap do Elasticsearch limitado e `.wslconfig` com memória suficiente.
- **R3:** prazo apertado (hoje é 07/12). Seguir a ordem da seção 11 do briefing: infraestrutura e API primeiro, views por último.
- **R4:** o código dos TFs 08–12 pode divergir do `src/` do professor. A referência é a do professor; os TFs servem de atalho.
