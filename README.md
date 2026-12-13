# Prova 2 · Frontend · UNIFAAT 2026.2

## Grupo

| Integrante | Nome | RA | GitHub | O que fez |
| --- | --- | --- | --- | --- |
| 1 | Gabriel Reis Cunha | 6325149 | https://github.com/gabrielreis354 | Docker Compose, redes, modelo de dados, login por cookie, API Contextual (`/me`), CRUDs, upload de foto e matrícula |
| 2 | Sirlande Martins | 6325269 | https://github.com/Sir-Jr | Workers e Jobs, Elasticsearch, cache Redis, websocket (chat), servidor MCP, Prometheus e Grafana |
| 3 | Weslley Lucas | 6325226 | https://github.com/lucaskenway | Frontend React + TypeScript: tipos e generics, cliente da API e as 9 views |

## Tema

**Faculdade:** alunos se matriculam em cursos, mantêm endereços e uma foto, conversam no chat do curso e são encontrados por uma busca.

Entidades: `User`, `Address` e `Course` (mais `Message`, do chat). Relação 1×N: `User` → `Address`. Relação N×N: `User` ↔ `Course` (a matrícula, pela pivô `course_user`). Imagem: campo `picture` da entidade `User`. A sala do chat é um curso: só entra quem está matriculado.

## Como rodar (do zero)

Requisitos: Docker com Compose v2. As portas 8080, 3002, 3003, 5172 e 15672 precisam estar livres. A primeira subida baixa e compila tudo (alguns minutos).

```sh
git clone https://github.com/gabrielreis354/prova-2-frontend-faculdade.git
cd prova-2-frontend-faculdade
cp .env.example .env
sh docker/gerar-segredos.sh
docker compose up -d --build
docker compose run --rm nodecommand-container node _command.js migrate
docker compose run --rm nodecommand-container node _command.js seed
docker compose run --rm nodecommand-container node _command.js reindex
```

Variáveis do `.env` que **precisam ser preenchidas**: nenhuma à mão. As senhas e o `JWT_SECRET` ficam vazios no `.env.example` porque segredo não vai para o git; o `docker/gerar-segredos.sh` os preenche com valores aleatórios, só na sua máquina. No Windows, rode os comandos no WSL ou no Git Bash.

Já tinha o projeto rodando com um `.env` antigo? O Postgres, o RabbitMQ e o Grafana guardam a senha antiga no volume. Apague o `.env`, rode `docker compose down -v` (**apaga os dados locais**) e repita os passos acima.

O `up` demora porque o Vite compila o frontend **dentro do Docker** e o resultado vai para o volume `public-volume`, que o Nginx serve. O RabbitMQ leva alguns segundos para ficar pronto, e os workers e o websocket reconectam sozinhos até ele responder. Confira com `docker compose ps`: todos devem estar `Up`.

## Endereços

| O que | URL |
| --- | --- |
| Aplicação (Nginx) | http://localhost:8080 |
| Grafana | http://localhost:3002 (usuário `admin`, senha em `GRAFANA_PASSWORD` no seu `.env`) |
| Painel do RabbitMQ | http://localhost:15672 (usuário em `RABBITMQ_USER` e senha em `RABBITMQ_PASSWORD` no seu `.env`) |
| Servidor MCP | http://localhost:3003/mcp |
| Vite HMR (só desenvolvimento) | http://localhost:5172 |

Portas publicadas no host: Nginx, MCP, Grafana, painel do RabbitMQ e o HMR do Vite. Só o Nginx aceita conexões da rede local; as outras escutam em `127.0.0.1`, ou seja, apenas no próprio computador. O HMR é um servidor de desenvolvimento das views (não é a aplicação); a porta 5672 do RabbitMQ **não** é publicada, só o painel 15672. Postgres, Redis, Elasticsearch e Prometheus **não têm porta publicada**.

## Usuário de teste

E-mail: `teste@exemplo.com` · Senha: `123456`

O seed também cria 10 alunos (`alice.souza@example.com`, senha `senha123`, entre outros), 5 cursos, endereços e as matrículas. O usuário de teste está matriculado em **Frontend** e **Banco de Dados**.

Para chamar a API com `curl` (o token vai no cookie `auth_token`):

```sh
TOKEN=$(curl -s -X POST localhost:8080/api/login -d 'email=teste@exemplo.com&password=123456' | python3 -c "import json,sys;print(json.load(sys.stdin)['token'])")
curl -s localhost:8080/api/me --cookie "auth_token=$TOKEN"
```

## Como provar cada servidor

| Item | Comando ou clique | Resultado esperado |
| --- | --- | --- |
| Redes (fronteira e dados) | `docker network inspect prova-2-frontend-faculdade_edge-network --format '{{range .Containers}}{{.Name}} {{end}}'` e o mesmo com `data-network` | `edge`: nginx, nodevitehmr, nodeweb, nodewebsocket, nodemcp, grafana. `data`: nodeweb, nodewebsocket, nodemcp, grafana, os dois workers, postgres, elasticsearch, redis, rabbitmq, prometheus |
| Banco escondido | `nc -zv localhost 5432` (e `9200`, `6379`, `5672`, `9090`) | recusa em todas |
| Nginx não alcança o banco | `docker compose exec nginx-container nc -zv postgres_host 5432` | falha (`bad address`) |
| `nodeweb` é a ponte | `docker compose exec nodeweb-container bash -c '</dev/tcp/postgres_host/5432 && echo conectou'` | `conectou` |
| Volume de estáticos | `docker compose down -v && docker compose up -d --build` | o site volta sozinho em http://localhost:8080 |
| Login por cookie e API Contextual | `curl -i localhost:8080/api/me` e depois com o `--cookie` do bloco acima | `401 Token ausente`; com o cookie, o perfil do dono do token (sem `password`) |
| Upload de imagem | `curl -F picture=@foto.png localhost:8080/api/me/picture --cookie "auth_token=$TOKEN"` e depois `GET /api/me/picture` | extensão inválida (`.pdf`) dá `400`; a imagem enviada volta idêntica |
| Fila e worker | `docker compose logs nodeworkersyncelastic-container` e `nodeworkersavemessage-container` | o `SyncElasticJob` e o `SaveMessageJob` rodando |
| Websocket | duas abas logadas (usuários diferentes) na mesma sala, em http://localhost:8080/chat | a mensagem e o "digitando…" aparecem nas duas |
| Elasticsearch | tela de busca (http://localhost:8080/search) ou `curl "localhost:8080/api/search/users?q=alcie" --cookie "auth_token=$TOKEN"` | resultados (com tolerância a erro de digitação), sem `password` |
| Cache Redis | `curl -i "localhost:8080/api/courses?page=1" --cookie "auth_token=$TOKEN"` duas vezes | `X-Cache: MISS` e depois `HIT` |
| MCP | `curl -s -X POST localhost:3003/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'` | as 3 Tools (`buscar_usuarios`, `listar_cursos`, `ultimas_mensagens_da_sala`) |
| Observabilidade | painel do Grafana, depois de navegar um pouco no site | gráficos com tráfego; `curl -i localhost:8080/api/metrics` dá `404` |

### Resultados obtidos (12/12/2026, em uma cópia limpa do projeto)

```text
edge-network: nginx nodevitehmr nodeweb nodewebsocket nodemcp grafana
data-network: nodeweb nodewebsocket nodemcp grafana nodeworkersyncelastic nodeworkersavemessage
              postgres elasticsearch redis rabbitmq prometheus

host  -> 9200, 6379, 5672, 9090        recusadas
nginx -> postgres_host 5432            nc: bad address 'postgres_host'
nodeweb -> postgres_host 5432          conectou

nodeworkersavemessage  | Mensagem 2 do usuário 1 salva na sala 1
nodeworkersavemessage  | Job executado: SaveMessageJob
nodeworkersyncelastic  | Usuário 11 sincronizado no Elasticsearch: created
nodeworkersyncelastic  | Job executado: SyncElasticJob
```

Se a porta 5432 responder no host, confira se há um PostgreSQL instalado na própria máquina: o do projeto não é publicado (`docker compose ps` mostra `5432/tcp`, sem `->`).

O `down -v` do teste do volume também apaga o banco: rode de novo `migrate`, `seed` e `reindex`.

### Painel do Grafana com tráfego

Abra http://localhost:3002/d/faculdade (requisições por rota, taxa de erro 4xx/5xx, acerto do cache e Jobs despachados).

![Painel do Grafana com tráfego](docs/grafana.png)

### Servidor MCP: `tools/call` e pergunta à IA

```sh
curl -s -X POST localhost:3003/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"buscar_usuarios","arguments":{"termo":"alcie"}}}'
# {"total": 1, "alunos": [{"id": 2, "nome": "Alice Souza", "email": "alice.souza@example.com"}]}
```

Para conectar o Claude Code: `claude mcp add --transport http faculdade http://localhost:3003/mcp`. Perguntas feitas à IA em 11/12/2026 e as Tools que ela escolheu sozinha:

| Pergunta | Tool escolhida | Resposta |
| --- | --- | --- |
| Quais alunos têm o nome parecido com Alcie? | `buscar_usuarios` (`termo: "Alcie"`) | Alice Souza |
| Quem é o professor de Banco de Dados? | `listar_cursos` | Ricardo Alves |
| O que a turma de Frontend falou no chat por último? | `listar_cursos`, para achar o id, e depois `ultimas_mensagens_da_sala` (`cursoId: 1`) | resumo das 3 mensagens da sala |

A sala só tem mensagens depois que alguém conversa no chat: o seed não cria nenhuma.

## Frontend: as 9 views

Roteiro executado com Playwright em 12/12/2026, com o projeto rodando no Docker (http://localhost:8080). `tsc --noEmit` sem erros e nenhum `any`, `require`, `else` ou `var` em `src/resources/js`:

```sh
docker compose exec nodevitehmr-container npx tsc --noEmit
grep -rnE ":\s*any\b|as any|<any>" src/resources/js                       # vazio
grep -rnE "require\(|module\.exports|\belse\b|\bvar\b" src/resources/js   # vazio
```

| View | O que foi conferido | Tela |
| --- | --- | --- |
| V1 Login | senha errada mostra "E-mail ou senha incorretos."; a certa grava o cookie e abre `/users` | [print](docs/telas/v1-login-erro.png) |
| V2 Usuários | tabela paginada; selo `cache: MISS` e, ao recarregar, `cache: HIT` | [print](docs/telas/v2-users.png) |
| V3 Meu perfil | foco no primeiro campo, edita o nome e mostra a mensagem de sucesso | [print](docs/telas/v3-profile.png) |
| V4 Minha foto | `.pdf` recusado antes de enviar; `.png` com preview, envio e a foto atual via blob | [print](docs/telas/v4-picture.png) |
| V5 Endereços | criar, editar e excluir | [print](docs/telas/v5-addresses.png) |
| V6 Cursos | criar e excluir com o mesmo `CrudManager` da V5 | [print](docs/telas/v6-courses.png) |
| V7 Matrícula | marcar um curso e salvar: "Matrícula salva: 3 curso(s)" | [print](docs/telas/v7-enrollment.png) |
| V8 Busca | "alcie" com debounce: uma única requisição, 1 resultado (Alice Souza) | [print](docs/telas/v8-search.png) |
| V9 Chat | duas sessões (Usuário de Teste e Carla Mendes) na sala Frontend: os dois online, "digitando…" e as mensagens nas duas abas | [aba A](docs/telas/v9-chat-aba-a.png) · [aba B](docs/telas/v9-chat-aba-b.png) · [digitando](docs/telas/v9-chat-digitando.png) |

Sem o cookie `auth_token` (apagado no navegador), abrir `/users` volta para `/login`.

![Chat em duas abas](docs/telas/v9-chat-aba-a.png)

## Diagramas

- Modelo de dados: [docs/modelo.md](docs/modelo.md)
- Arquitetura: [docs/arquitetura.md](docs/arquitetura.md)

## Desenvolvimento

- O Nodemon dentro dos containers pode não detectar mudanças de arquivos quando o projeto está em `/mnt/c` (WSL). Se a API ou um worker continuar com o código antigo: `docker compose restart nodeweb-container` (ou o serviço alterado).
- Comandos: `migrate`, `migrate:rollback`, `seed` e `reindex`, sempre com `docker compose run --rm nodecommand-container node _command.js <comando>`.

## O que não ficou pronto

Nada: todos os itens do briefing foram entregues.
