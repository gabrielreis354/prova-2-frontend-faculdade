# Parte 1 — Infraestrutura e API (Gabriel Reis Cunha · 6325149)

**Itens da nota:** 1 (Docker/volume/.env/entrega), 2 (redes), 3 (entrypoints), 8 (API, modelo, cookie, contextual), num total de **5,0 pts**.
**Entrypoints:** `_web.js` (Controllers) e `_command.js` (Commands).
**Contrato:** [divisao.md](divisao.md). Quem depende desta parte: a Parte 2 (Services, tabelas) e a Parte 3 (rotas REST).

> A Parte 1 é a fundação. O objetivo é deixar o **compose de pé e as tabelas criadas no dia 08/12**, para Sirlande e Weslley começarem.

## P1.1 — Docker Compose e volume de estáticos (item 1) · 07–08/12
**Arquivos:** `docker-compose.yml`, `.env.example`, `.gitignore`, `docker/*/Dockerfile`.

Mudanças no compose:
1. **Remover portas:**
   - `postgres-container` (sem `ports:`);
   - `redis-container` (sem `ports:`);
   - `prometheus-container` (sem `ports:`);
   - `rabbitmq-container`: deixar só `15672` e justificar no README.
2. **Remover serviços:**
   - `nodeworker-container` (o genérico, fila `default`);
   - `nodeworkerassistant-container` (Bedrock/@ia, fora do escopo e **custo AWS**).
3. **Criar** `nodeworkersyncelastic-container`, copiando o `save-message` com `command: ["--queue", "sync-elastic"]`, `ELASTIC_HOST` e a rede só `data-network`.
4. **Ajustar o `nodemcp-container`:** entra na `edge-network` (ponte) e mantém a porta 3003.
5. **Ajustar o `nodevitecompiler-container`:** `network_mode: none` (o briefing diz "nenhuma rede"). O `npm install` fica no build.
6. **Ajustar o `nginx-container`:** tirar o volume `./aulas`; montar `public-volume:/var/www:ro`.
7. **Ajustar o Postgres:** tirar o volume `./src/docker/postgres/init` se ele não existir no repo.
8. **Limpar o `.env.example`:**
   - remover `AWS_*`, `BEDROCK_*`, `ADMIN_TOKEN` e `HOST_LAN_IP` (se não forem mais usados);
   - `POSTGRES_HOST=postgres_host`;
   - placeholders explicativos `JWT_SECRET=troque-por-uma-string-longa`, `POSTGRES_USER=unifaat`, `POSTGRES_PASSWORD=troque`, `RABBITMQ_USER=...`, `RABBITMQ_PASSWORD=...`.

**Verificar:**
```sh
docker compose config -q
docker compose up -d --build && docker compose ps     # todos Up, nenhum restarting
docker compose down -v && docker compose up -d --build && curl -I localhost:8080   # o site volta sozinho
```

## P1.2 — Redes (item 2) · 08/12
A tabela 7.1 do briefing já está no `plan.md` §3. Rodar os 4 testes e **guardar a saída para o README**:
```sh
docker network inspect prova-2-frontend-faculdade_edge-network --format '{{range .Containers}}{{.Name}} {{end}}'
docker network inspect prova-2-frontend-faculdade_data-network --format '{{range .Containers}}{{.Name}} {{end}}'
nc -zv localhost 5432; nc -zv localhost 9200; nc -zv localhost 6379          # recusa
docker compose exec nginx-container sh -c 'nc -zv postgres_host 5432'          # falha
docker compose exec nodeweb-container sh -c 'nc -zv postgres_host 5432'        # conecta
```
Se a imagem não tiver `nc`, há duas saídas:
- instalar no Dockerfile (`apt-get install -y netcat-openbsd` no Node, `apk add netcat-openbsd` no Nginx alpine);
- testar com `bash -c '</dev/tcp/postgres_host/5432'`.

## P1.3 — Modelo de dados (item 8) · 08/12
**Arquivos:**
- `src/database/migrations/` (ver abaixo);
- `src/app/Models/` (ver abaixo);
- `src/database/relations.js`;
- `src/database/seeds/initialSeed.js`.

**Migrations:** renumerar e consolidar.
- `001_create_users_table` (`picture` incluído);
- `002_create_addresses_table`;
- `003_create_courses_table`;
- `004_create_course_user_table` (único `user_id` + `course_id`);
- `005_create_messages_table` (com `course_id`).
- Remover `tasks` e `003_add_profile_fields`. Se os campos forem úteis, juntar no 001.

**Models:**
- `UserModel` com `defaultScope` excluindo `password` e um scope `withPassword` para o login;
- `AddressModel`, `CourseModel`, `CourseUserModel` e `MessageModel` (com `course_id`), baseados no DW (`aula_akasa/unifaat-2026-dw-project/app/Models`);
- remover `TaskModel`.

**`relations.js`:**
- `User.hasMany(Address)`;
- `Address.belongsTo(User)`;
- `User.belongsToMany(Course, { through: CourseUser })` e o inverso;
- `Message.belongsTo(User)`;
- `Message.belongsTo(Course)`.

**Seed:**
- `teste@exemplo.com` / `123456`, mais cerca de 10 usuários, todos com `bcrypt.hash`;
- 5 cursos;
- 1–2 endereços por usuário;
- o usuário de teste matriculado em 2 cursos.

**Verificar:**
```sh
docker compose run --rm nodecommand-container node _command.js migrate
docker compose run --rm nodecommand-container node _command.js seed
docker compose exec postgres-container psql -U $POSTGRES_USER -d $POSTGRES_DB -c '\dt'
```

## P1.4 — Services de domínio (item 3) · 09/12
Pasta `src/app/Services/`. **Toda regra fica aqui.** Controller, Event, Job, Tool e Command só chamam o Service.

| Service | Funções (o contrato completo está em `divisao.md`) |
| --- | --- |
| `UserService` | `create` (bcrypt + `SyncElasticJob.dispatch`), `authenticate(email, password)` (`bcrypt.compare` → JWT com `expiresIn`), `findById`, `update` (+ dispatch), `remove` (+ dispatch), `paginate` |
| `AddressService` | sempre filtra por `user_id` do token (`where: { id, user_id }`) |
| `CourseService` | CRUD, `paginate`, `listAll`, `isEnrolled` |
| `EnrollmentService` | `enroll` substitui as matrículas pelo array, numa transação; `unenroll` |
| `utils/paginate.js` | helper `paginate(Model, { page, limit, ...options })` → `{page, limit, total, next, data}` (DRY entre `users`, `courses` e busca) |

## P1.5 — Autenticação, cookie e API Contextual (item 8) · 09/12
**Arquivos:** `src/app/Http/Middlewares/`, `src/routes/router.js`, `src/routes/apis/*`.

1. **`ParseCookiesMiddleware`** (já existe): confirmar que popula `request.cookies`.
2. **Um único `AuthMiddleware`**, no padrão do briefing:
   - 401 distinto para "Token ausente", "Token inválido" e "Token expirado";
   - `request.userId`.
   - Remover `AuthTokenMiddleware`, `AdminMiddleware` e os `RedirectIf*` que não forem usados pelas views.
3. **`POST /login`** (`LoginController` → `UserService.authenticate`): devolve `{ token }`. O frontend grava o cookie (padrão da Aula 04).
4. **`POST /users`** público (`CreateUserController`), com validação de `name`, `email` e `password` (mín. 6) e e-mail único (409).
5. **Rotas `/me`** (Controllers finos em `Http/Controllers/Me/`):
   - `GetMeController` e `UpdateMeController` (ignora `id` e `password` vindos do corpo, ou faz hash se trocar a senha);
   - `UploadPictureController`: usar o `VerifyImageMiddleware` que já existe, com as extensões `jpg`, `jpeg`, `png`, `gif` e `webp`; o multer grava em `storage/users`;
   - `GetPictureController`: `response.sendFile`, 404 se não houver imagem;
   - `ListMyAddresses`, `CreateMyAddress`, `UpdateMyAddress` e `DeleteMyAddress`;
   - `ListMyCourses`, `EnrollController` (`{ courseIds }`) e `UnenrollController`.
6. **Rotas de curso:** `List`, `Get`, `Create`, `Update` e `Delete` de `CourseController`. `GET /users` paginado.
7. **Remover rotas da aula:**
   - `taskRouter` e `taskContextRouter`;
   - `ReportController`, `ToggleCacheController`, `ListFilesController` e `GetFileController`;
   - os `Views/*` que sobrarem.
   - **Atenção:** confirmar com o Weslley quais views EJS/HTML o Nginx/Express ainda servem.
8. **Swagger em `/docs`:** opcional, só se já funcionar.

**Verificar** (guardar para o README):
```sh
curl -s -X POST localhost:8080/api/users -H 'Content-Type: application/json' -d '{"name":"X","email":"x@x.com","password":"123456"}'
TOKEN=$(curl -s -X POST localhost:8080/api/login -d 'email=teste@exemplo.com&password=123456' | jq -r .token)
curl -s localhost:8080/api/me --cookie "auth_token=$TOKEN"                          # sem password
curl -s -X PUT localhost:8080/api/me --cookie "auth_token=$TOKEN" -H 'Content-Type: application/json' -d '{"id":999,"name":"Novo"}'  # id ignorado
curl -si localhost:8080/api/me                                                       # 401 Token ausente
curl -si localhost:8080/api/me --cookie "auth_token=lixo"                            # 401 Token inválido
curl -s -F picture=@foto.png localhost:8080/api/me/picture --cookie "auth_token=$TOKEN"
curl -s -F picture=@doc.pdf  localhost:8080/api/me/picture --cookie "auth_token=$TOKEN"   # 400
curl -s -X POST localhost:8080/api/me/courses --cookie "auth_token=$TOKEN" -H 'Content-Type: application/json' -d '{"courseIds":[1,3]}'
```

## P1.6 — Commands (item 3) · 08–10/12
- Manter `MigrationCommand` (`migrate`), `MigrationRollbackCommand` e `SeedCommand` (`seed`).
- Remover o `CreateExampleJobCommand`.
- O **`reindex`** é da Parte 2 (despacha Jobs), mas usa o `UserService`/`UserModel` daqui.

## P1.7 — Documentação e entrega · 12–15/12
1. **`docs/modelo.md`**: Mermaid `erDiagram` com `users`, `addresses` (1×N), `courses`, `course_user` (pivô N×N), `messages` e o campo `picture` destacado.
2. **`docs/arquitetura.md`**: Mermaid com:
   - os 5 entrypoints e suas unidades;
   - os containers de dados;
   - as 2 redes com seus membros;
   - as portas publicadas;
   - o caminho da mensagem do chat: navegador → websocket → exchange → fila dinâmica → clientes, e websocket → `save-message` → worker → Postgres.
   - **Comparar caixa a caixa com o `docker-compose.yml`.**
3. **`README.md`** no template da prova:
   - grupo com usuários do GitHub e "o que fez";
   - como rodar do zero;
   - endereços e usuário de teste;
   - tabela "como provar cada servidor", com **saídas reais** coletadas das 3 partes;
   - o que não ficou pronto.
4. **Teste em clone limpo** (13/12): `git clone` numa pasta nova, seguir **só o README** e conferir CA1–CA14. Depois, `docker compose down -v`.
5. **PR de entrega (até 15/12, de preferência 14/12):**
   ```sh
   # pasta separada, clone do FORK do repo do professor
   git switch main && git pull --ff-only upstream main
   git switch -c 6325149-prova-2
   mkdir 6325149-prova-2 && $EDITOR 6325149-prova-2/entrega.md
   git add 6325149-prova-2 && git commit -m "Prova 2" && git push -u origin 6325149-prova-2
   gh pr create --repo luan-tavares/unifaat-2026-frontend --base main \
     --head gabrielreis354:6325149-prova-2 \
     --title "PROVA-2 · 6325149 · Gabriel Reis Cunha" --body-file 6325149-prova-2/entrega.md
   ```
   Conteúdo do `entrega.md`:
   ```text
   Repositório: https://github.com/gabrielreis354/prova-2-frontend-faculdade

   Integrante 1
   Nome: Gabriel Reis Cunha
   RA: 6325149

   Integrante 2
   Nome: Sirlande Martins
   RA: 6325269

   Integrante 3
   Nome: Weslley Lucas
   RA: 6325226
   ```

## Checklist de pronto da Parte 1
- [ ] Compose sobe tudo e `down -v` + `up` recria o site.
- [ ] Os 4 testes de rede batem com a tabela 7.1.
- [ ] As 5 tabelas existem e o seed popula todas, inclusive a N×N.
- [ ] Login com bcrypt + JWT com expiração; 401 ausente, inválido e expirado.
- [ ] As rotas `/me` não aceitam id do cliente e nenhuma resposta tem `password`.
- [ ] Upload valida a extensão e `GET /me/picture` devolve a imagem.
- [ ] CRUD de cursos, CRUD de endereços e matrícula N×N funcionando via `curl`.
- [ ] Controllers finos: regra só nos Services.
- [ ] Diagramas batem com o compose; README testado em clone limpo.
- [ ] PR `6325149-prova-2` aberto antes de 15/12 às 23:59:59.
