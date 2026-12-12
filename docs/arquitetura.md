# Arquitetura

O diagrama abaixo bate com o `docker-compose.yml`: cada caixa é um serviço do compose.

- **5 entrypoints**, cada um com a sua unidade de execução e um container próprio.
- **2 redes:** `edge-network` (fronteira) e `data-network` (dados).
- **Portas publicadas no host:** Nginx (8080), MCP (3003), Grafana (3002), painel do RabbitMQ (15672) e Vite HMR (5172, só para desenvolvimento). Só o Nginx aceita a rede local; as demais escutam em `127.0.0.1`.
- **Postgres, Redis, Elasticsearch e Prometheus não têm `ports:`.**

```mermaid
flowchart LR
    subgraph HOST["Host (navegador / IA)"]
        BR["Navegador"]
        IA["IA (harness MCP)"]
    end

    subgraph EDGE["edge-network (fronteira)"]
        NGINX["nginx<br/>porta 8080"]
        HMR["nodevitehmr<br/>porta 5172 (dev)"]
        GRAF["grafana<br/>porta 3002"]
    end

    subgraph BRIDGE["Ponte: edge-network + data-network"]
        WEB["nodeweb<br/>_web.js · Controller"]
        WS["nodewebsocket<br/>_websocket.js · Event"]
        MCP["nodemcp<br/>_mcp.js · Tool<br/>porta 3003"]
    end

    subgraph DATA["data-network (dados)"]
        W1["nodeworkersavemessage<br/>_worker.js --queue=save-message · Job"]
        W2["nodeworkersyncelastic<br/>_worker.js --queue=sync-elastic · Job"]
        CMD["nodecommand (efêmero)<br/>_command.js · Command"]
        PG[("postgres")]
        ES[("elasticsearch")]
        RD[("redis")]
        RMQ{{"rabbitmq<br/>painel 15672"}}
        PROM["prometheus"]
    end

    subgraph NONET["Sem rede"]
        VITE["nodevitecompiler<br/>vite build --watch"]
    end

    PUB[("public-volume")]
    STO[("storage-volume<br/>fotos")]

    BR -->|HTTP 8080| NGINX
    BR -->|HMR 5172| HMR
    BR -->|painel 3002| GRAF
    IA -->|MCP 3003| MCP

    VITE -->|escreve| PUB
    PUB -->|lê, read-only| NGINX
    PUB -.->|lê, read-only| WEB
    WEB --- STO

    NGINX -->|/api/ sem o prefixo| WEB
    NGINX -->|/socket.io/| WS

    WEB --> PG
    WEB --> RD
    WEB -->|busca| ES
    WEB -->|despacha SyncElasticJob| RMQ
    WS -->|exchange notifications e SaveMessageJob| RMQ
    WS -->|chat:join confere a matrícula| PG
    MCP --> PG
    MCP --> ES

    RMQ -->|fila sync-elastic| W2
    RMQ -->|fila save-message| W1
    W1 -->|grava a mensagem| PG
    W2 -->|indexa o usuário| ES
    W2 --> PG
    CMD --> PG
    CMD -->|reindex: despacha Jobs| RMQ

    PROM -->|pull /metrics| WEB
    PROM -->|pull /metrics| WS
    GRAF -->|lê| PROM
```

## Redes e portas

| Container | `edge-network` | `data-network` | Porta no host |
| --- | --- | --- | --- |
| nginx | ✔ | | 8080 |
| nodevitehmr | ✔ | | 5172 (só desenvolvimento) |
| nodevitecompiler | | | |
| nodeweb | ✔ | ✔ | |
| nodewebsocket | ✔ | ✔ | |
| nodemcp | ✔ | ✔ | 3003 |
| grafana | ✔ | ✔ | 3002 |
| nodeworkersavemessage, nodeworkersyncelastic, nodecommand | | ✔ | |
| postgres, elasticsearch, redis, prometheus | | ✔ | |
| rabbitmq | | ✔ | 15672 (só o painel) |

## Unidades de execução

| Entrypoint | Container | Unidade | Pasta |
| --- | --- | --- | --- |
| `_web.js` | nodeweb | Controller | `src/app/Http/Controllers` |
| `_websocket.js` | nodewebsocket | Event | `src/app/Events/Chat` |
| `_worker.js --queue=...` | um container por fila | Job | `src/app/Jobs` |
| `_command.js` | nodecommand | Command | `src/app/Commands` |
| `_mcp.js` | nodemcp | Tool | `src/app/Tools` |

A regra de negócio fica em `src/app/Services` e é compartilhada por todas as unidades.

## Caminho de uma mensagem do chat

```mermaid
sequenceDiagram
    participant A as Navegador A (matriculado)
    participant N as nginx
    participant W as nodewebsocket
    participant X as exchange notifications (RabbitMQ)
    participant Q as fila dinâmica deste servidor
    participant S as fila save-message
    participant K as nodeworkersavemessage
    participant P as postgres
    participant B as Navegador B

    A->>N: chat:message (cookie auth_token)
    N->>W: /socket.io/ (upgrade)
    W->>X: publica (não grava no banco)
    X->>Q: cópia para cada servidor websocket
    Q->>W: entrega
    W-->>A: chat:message
    W-->>B: chat:message
    W->>S: dispara SaveMessageJob
    S->>K: consome
    K->>P: grava a mensagem
```
