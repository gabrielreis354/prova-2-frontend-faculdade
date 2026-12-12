# Modelo de dados

Domínio **Faculdade**: usuários, endereços e cursos. As **3 entidades** com Model, migration e CRUD são `users`, `addresses` e `courses`. As relações são:

- **1×N:** um usuário tem vários endereços (`addresses.user_id`).
- **N×N:** usuário ↔ curso (a matrícula), pela **tabela pivô `course_user`**, que tem o seu próprio Model (`CourseUserModel`).
- **Imagem:** o campo `users.picture` guarda o nome do arquivo da foto; o arquivo fica no volume `storage-volume`.
- **Chat:** a sala é um curso. `messages` guarda as mensagens; quem grava é o `SaveMessageJob`.

```mermaid
erDiagram
    users ||--o{ addresses : "1×N: tem"
    users ||--o{ course_user : "N×N"
    courses ||--o{ course_user : "N×N"
    users ||--o{ messages : "escreve"
    courses ||--o{ messages : "sala do chat"

    users {
        int id PK
        varchar name
        varchar email UK
        text password "hash bcrypt"
        text picture "nome do arquivo da foto (imagem)"
        timestamptz created_at
        timestamptz updated_at
    }
    addresses {
        int id PK
        int user_id FK
        varchar name
        varchar district
        varchar city
        timestamptz created_at
        timestamptz updated_at
    }
    courses {
        int id PK
        varchar name
        varchar professor
        timestamptz created_at
        timestamptz updated_at
    }
    course_user {
        int id PK
        int user_id FK "UNIQUE com course_id"
        int course_id FK "UNIQUE com user_id"
        timestamptz created_at
    }
    messages {
        int id PK
        int course_id FK
        int user_id FK
        text text
        timestamptz created_at
    }
```

As migrations estão em `src/database/migrations/` (001 a 005) e os Models em `src/app/Models/`. As relações do Sequelize ficam em `src/database/relations.js`.
