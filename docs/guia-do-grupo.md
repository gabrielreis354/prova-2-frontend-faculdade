# Prova 2 · Frontend · UNIFAAT 2026.2 · Faculdade

> **Guia interno do grupo** (visão geral da prova e divisão do trabalho). O README oficial, que o professor segue para rodar o projeto, está na raiz do repositório.

## ⏰ Datas que não podem passar

| Data | O quê |
| --- | --- |
| **14/12/2026 (segunda)** | **Aula oficial. OS TRÊS precisam ir e assinar a lista.** Quem faltar fica com **nota ZERO**, mesmo com o projeto entregue. |
| **15/12/2026 às 23:59:59** | Último commit que conta e PR de entrega aberto (pelo Gabriel) |

## Grupo

| # | Nome | RA | Parte |
| --- | --- | --- | --- |
| 1 | Gabriel Reis Cunha | 6325149 | [Parte 1: Infra e API](../specs/014-prova2-projeto-grupo/parte-1-gabriel.md) |
| 2 | Sirlande Martins | 6325269 | [Parte 2: Worker, Websocket, Busca, Cache, MCP, Observabilidade](../specs/014-prova2-projeto-grupo/parte-2-sirlande.md) |
| 3 | Weslley Lucas | 6325226 | [Parte 3: Frontend (React + TS)](../specs/014-prova2-projeto-grupo/parte-3-weslley.md) |

## O que é a prova, em 1 minuto

A prova é um **projeto em grupo** e não tem prova escrita. Partimos da API do DW (usuários, endereços, cursos, login JWT, upload de foto) e a transformamos numa **arquitetura de vários servidores**, com um **frontend React + TypeScript** por cima. Tudo sobe com **um comando** (`docker compose up -d --build`).

O professor **clona este repositório, segue o README e confere se cada peça está no lugar certo**. Usar IA é permitido e não há arguição. **Vale o que roda.**

**Documentos oficiais da prova** (leiam pelo menos o briefing):
- Regras de entrega: https://github.com/luan-tavares/unifaat-2026-frontend/tree/main/aulas/prova-2
- O que o projeto precisa ter: `aulas/prova-2/briefing.md` no mesmo repositório

## Nosso tema: Faculdade

| | |
| --- | --- |
| **Entidades** | `User`, `Address` e `Course` (mais `Message`, do chat) |
| **Relação 1×N** | um usuário tem vários endereços |
| **Relação N×N** | usuário ↔ curso (matrícula), pela tabela pivô `course_user` |
| **Imagem** | foto do usuário (`picture`) |
| **Sala do chat** | um curso; **só entram os matriculados** |
| **Busca (Elasticsearch)** | usuários por nome ou e-mail |
| **Cache (Redis)** | listagens de usuários e de cursos |

## A arquitetura

O projeto tem **5 entrypoints**. Cada um é um processo com container próprio e com a sua **unidade de execução**:

| Entrypoint | Unidade | Pasta | Quem chama |
| --- | --- | --- | --- |
| `_web.js` | Controller | `src/app/Http/Controllers` | o navegador (HTTP) |
| `_websocket.js` | Event | `src/app/Events/Chat` | o chat (Socket.IO) |
| `_worker.js --queue=x` | Job | `src/app/Jobs` | a fila do RabbitMQ |
| `_command.js` | Command | `src/app/Commands` | o terminal |
| `_mcp.js` | Tool | `src/app/Tools` | uma IA, por MCP |

**A regra de negócio fica SEMPRE em `src/app/Services`.** Controller, Event, Job, Tool e Command só chamam o Service. Regra copiada em dois lugares é erro na correção.

**Dados:** Postgres, RabbitMQ, Elasticsearch e Redis.
**Observabilidade:** Prometheus e Grafana.
**Frontend:** o Vite compila `src/resources/` **dentro do Docker** para um volume que o Nginx serve.

**Duas redes:**
- `edge-network`: o que o navegador alcança.
- `data-network`: os bancos. **Nenhum banco tem porta aberta para fora.**

## Como a nota é composta (10 pontos)

| # | Item | Pontos | Parte |
| --- | --- | --- | --- |
| 1 | Docker Compose, volume de estáticos, `.env` e entrega | 1,0 | 1 |
| 2 | Redes: fronteira e dados | 1,0 | 1 |
| 3 | Entrypoints e unidades de execução | 1,5 | 1 + 2 |
| 4 | Websocket, Events, Worker e Jobs | 1,5 | 2 |
| 5 | Elasticsearch e Redis | 1,0 | 2 |
| 6 | Servidor MCP (3 Tools) | 0,5 | 2 |
| 7 | Observabilidade | 0,5 | 2 |
| 8 | API, modelo de dados, cookie e API Contextual | 1,0 | 1 |
| 9 | Tipagem e generics | 1,0 | 3 |
| 10 | Views React e fontes ECMAScript | 1,0 | 3 |

**O que zera um item** (cuidado!):
- banco com porta publicada ou na `edge-network`;
- regra de negócio no Controller, Event ou Tool;
- Event que grava no banco direto (tem de ser via Job);
- websocket sem JWT;
- rota `/me` que aceita id vindo do cliente;
- JWT em `localStorage`;
- `any` no TypeScript;
- `require`;
- senha sem `bcrypt`;
- segredo commitado;
- build do Vite fora do Docker.

## 👉 Divisão do trabalho

**Comece por aqui:** [specs/014-prova2-projeto-grupo/divisao.md](../specs/014-prova2-projeto-grupo/divisao.md). Ele tem o **contrato entre as partes** (tabelas, rotas, filas, eventos do chat), o fluxo de git e o cronograma.

Depois, **a sua parte**:
- **Gabriel:** [parte-1-gabriel.md](../specs/014-prova2-projeto-grupo/parte-1-gabriel.md). Docker, redes, banco, login/cookie, rotas `/me`, CRUDs, README final e PR de entrega.
- **Sirlande:** [parte-2-sirlande.md](../specs/014-prova2-projeto-grupo/parte-2-sirlande.md). Worker/Jobs, Elasticsearch, Redis, websocket (chat), MCP, Prometheus/Grafana.
- **Weslley:** [parte-3-weslley.md](../specs/014-prova2-projeto-grupo/parte-3-weslley.md). Tipos e generics, cliente da API e as 9 telas (login → chat).

Contexto da decisão (spec, plano técnico, tarefas): [spec.md](../specs/014-prova2-projeto-grupo/spec.md) · [plan.md](../specs/014-prova2-projeto-grupo/plan.md) · [tasks.md](../specs/014-prova2-projeto-grupo/tasks.md)

## Primeiros passos (cada integrante)

```sh
# 1. aceite o convite de colaborador no GitHub (chega por e-mail)
git clone https://github.com/gabrielreis354/prova-2-frontend-faculdade.git
cd prova-2-frontend-faculdade

# 2. confira que os commits vão sair com A SUA conta (obrigatório para a nota individual)
git config user.name "Seu Nome"
git config user.email "seu-email-do-github@exemplo.com"

# 3. suba o projeto
cp .env.example .env
sh docker/gerar-segredos.sh # preenche as senhas e o JWT_SECRET
docker compose up -d --build
docker compose ps           # todos "Up"

# 4. trabalhe numa branch da sua parte e abra PR para a main
git switch -c p2/sync-elastic-job     # p1/... Gabriel · p2/... Sirlande · p3/... Weslley
git add . && git commit -m "feat(worker): SyncElasticJob na fila sync-elastic"
git push -u origin p2/sync-elastic-job
```

**Regras rápidas:**
- Nunca commitar `.env`, `node_modules` ou `src/public/`.
- Padrão do curso:
  - sem `else`;
  - só `const`;
  - sem `any`;
  - `import`/`export`;
  - booleanos `isXxx`.
- **Todos precisam ter commits** no histórico. Quem não aparecer perde nota.
- Mudou alguma coisa do contrato (rota, payload, evento)? **Avise no grupo antes.**
