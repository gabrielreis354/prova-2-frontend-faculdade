# Parte 3 — Frontend (Weslley Lucas · 6325226)

**Itens da nota:** 9 (tipagem e generics) e 10 (views React e fontes ECMAScript), num total de **2,0 pts**. A V9 integra com o websocket da Parte 2.
**Pasta:** `src/resources/` (o Vite compila para o `public-volume` dentro do Docker).
**Contrato:** [divisao.md](divisao.md). Rotas e payloads **exatamente** como estão lá. Enquanto a API não estiver pronta, dá para trabalhar com dados fictícios tipados (*mock*) no próprio componente e trocar depois.

## Regras que valem para todos os arquivos (a banca confere)
- **TypeScript `strict`**, `npx tsc --noEmit` sem erros e **nenhum `any`** (nem `as any`). Para erro desconhecido, usar `unknown` + `getErrorMessage`.
- **ESM:** `import`/`export`, nunca `require`.
- **Sem `else` / `else if`:** usar early return. **Só `const`.**
- Booleanos `isLoading` / `setIsLoading`. Handlers com nome (`handleSubmit`, `handleNextPage`), sem lógica dentro do JSX.
- **Nenhum Axios solto em componente:** toda chamada fica em `resources/js/api/`, uma função por rota, com tipo de entrada e saída.
- **3 estados visíveis** em toda tela que chama a API: carregando, erro (mensagem legível) e sucesso.
- Usar com naturalidade: `async`/`await` + `try`/`catch`, `Promise.all`, desestruturação, spread/rest, template literals, `?.` e `??`.

## Preparação · 07–08/12
1. Aceitar o convite no GitHub, clonar o repo e configurar `git config user.name` e `user.email` **com a sua conta**.
2. Subir com `docker compose up -d --build`. Para desenvolver, usar o HMR em `http://localhost:5172`; o build oficial aparece em `http://localhost:8080`.
3. Ler o que já existe:
   - `resources/js/api/_clientApi.ts`;
   - `hooks/useAxios.ts`;
   - `pages/login.tsx`, `users.tsx` e `chat.tsx`;
   - `types/`;
   - `docker/node24-vite-compiler/vite.config.js` e `src/vite.config.js`.

## P3.1 — Base tipada (item 9) · 08–09/12
**Arquivos:** `resources/js/types/`, `resources/js/api/`, `resources/js/hooks/`, `resources/js/components/`, `resources/js/utils/`.

1. **`types/models.ts`**, com tipos derivados e não copiados:
   ```ts
   export type Address = { id: number; user_id: number; name: string; district: string; city: string }
   export type Course = { id: number; name: string; professor: string }
   export type User = { id: number; name: string; email: string; picture: string | null; addresses?: Address[]; courses?: Course[] }
   export type Message = { roomId: number; userId: number; userName: string; text: string; sentAt: string }
   export type UserCreate = Pick<User, "name" | "email"> & { password: string }
   export type UserUpdate = Partial<Pick<User, "name" | "email">>
   export type AddressCreate = Omit<Address, "id" | "user_id">
   export type CourseCreate = Omit<Course, "id">
   export type Paginated<T> = { page: number; limit: number; total: number; next: number | null; data: T[] }
   ```
2. **`types/chat.ts`**: `ClientToServerEvents` e `ServerToClientEvents` com os eventos do contrato (`chat:join`, `chat:message`, `chat:typing`, `chat:online`, `chat:error`).
3. **`api/_clientApi.ts`**: um único Axios com `baseURL: "/api"` e `withCredentials: true`. O interceptor de resposta, no **401**, apaga o cookie (`auth_token=; path=/; max-age=0`) e manda para `/login`.
4. **`api/createCrudApi.ts`**: a peça genérica própria, `createCrudApi<T extends { id: number }, TCreate>(resource)`, com `list(page, limit)`, `get(id)`, `create(body)`, `update(id, body)` e `remove(id)`.
   - `courseApi = createCrudApi<Course, CourseCreate>("courses")`;
   - `myAddressApi = createCrudApi<Address, AddressCreate>("me/addresses")`.
5. **Funções específicas** (uma por rota), cada uma com entrada e saída tipadas:

| Arquivo | Funções |
| --- | --- |
| `api/authApi.ts` | `login`, `register` |
| `api/meApi.ts` | `getMe`, `updateMe`, `uploadPicture`, `getPictureBlob` |
| `api/userApi.ts` | `listUsers` (devolve também o `X-Cache`), `searchUsers` |
| `api/enrollmentApi.ts` | `listMyCourses`, `enroll`, `unenroll` |

   Para o selo de cache, `listUsers` devolve `{ page: Paginated<User>; cache: "HIT" | "MISS" }`, lendo `headers["x-cache"]`.
6. **Hooks:**
   - `useAxios<T>` (já existe): conferir que tem cancelamento (`AbortController`) na limpeza do `useEffect`;
   - **novo** `useDebounce<T>(value, delay = 300)`;
   - **novo** `useAuthGuard()`: sem cookie `auth_token`, redireciona para `/login`.
7. **Componentes comuns:**
   - `Header`, com links para as 9 views e o botão **Sair** (apaga o cookie e vai para o login);
   - `Loading`, `ErrorMessage` e `Pagination` ("Anterior" e "Próxima" usando `next`);
   - (opcional) `Table<T>` genérica.
8. **Poda:** remover páginas e arquivos da aula:
   - `counter`, `hooks`, `refs` e `tasks`;
   - `listeners/`, `render/` e `teste.ts`;
   - as APIs de task.
   - Combinar com o Gabriel quais rotas de view o Express e o Nginx servem.

**Verificar:** `docker compose exec nodevitehmr-container npx tsc --noEmit` sem erros (ou rodar dentro de `src/`).

## P3.2 — Vite (item 10) · 08/12
- `vite.config.js` (o do compilador e o do HMR) com `root: 'resources'`, o plugin do React, saída `../public` e **uma entrada por view**: `login.html`, `users.html`, `profile.html`, `picture.html`, `addresses.html`, `courses.html`, `enrollment.html`, `search.html` e `chat.html`.
- Cada `.html` carrega o seu `js/pages/<view>.tsx`.
- Combinar com o Gabriel se o Nginx serve `/users` → `users.html` (`try_files $uri $uri.html`) ou se precisa de rota.

**Verificar:** `docker compose down -v && docker compose up -d --build`, depois abrir `http://localhost:8080/login`.

## P3.3 — As 9 views (item 10) · 09–12/12
Toda view, menos o login, chama `useAuthGuard()` e renderiza o `Header`.

| View | Arquivo | Chamadas | O que precisa aparecer (a banca confere) |
| --- | --- | --- | --- |
| **V1 Login e cadastro** | `pages/login.tsx` | `login`, `register` | form controlado, validação antes de enviar, `URLSearchParams` no login, grava o cookie `auth_token` (`path=/; max-age=86400; SameSite=Strict`), erro no 401, alterna para "Criar conta" |
| **V2 Lista paginada** | `pages/users.tsx` | `listUsers(page, limit)` | tabela, Anterior/Próxima (Próxima desabilitada se `next === null`), **selo HIT/MISS** |
| **V3 Meu perfil** | `pages/profile.tsx` | `getMe`, `updateMe` | form controlado com nome e e-mail, `useRef` para focar o primeiro campo, mensagem de sucesso |
| **V4 Minha foto** | `pages/picture.tsx` | `uploadPicture`, `getPictureBlob` | `useRef` no `<input type=file>`, rejeita extensão inválida **antes** de enviar, **preview** com `URL.createObjectURL` (com `revokeObjectURL` na limpeza), `FormData`, mostra a foto atual via blob, `picture ?? "sem foto"` |
| **V5 Meus endereços** | `pages/addresses.tsx` | `myAddressApi.*` | lista + form criar/editar + excluir, estado levantado (lista no pai, form no filho via props tipadas) |
| **V6 Cursos** | `pages/courses.tsx` | `courseApi.*` | CRUD completo reaproveitando o **mesmo** form/lista genéricos da V5 quando possível |
| **V7 Matrícula** | `pages/enrollment.tsx` | `courseApi.list` + `listMyCourses` com `Promise.all`; `enroll({ courseIds })` | checkboxes, `toggleCourse(selectedIds, courseId)` do briefing (8.1), salvar envia o array |
| **V8 Busca** | `pages/search.tsx` | `searchUsers(q)` | `useDebounce` de 300 ms, `useEffect` com limpeza/cancelamento, estados vazio/carregando/erro/resultados |
| **V9 Chat da sala** | `pages/chat.tsx` | Socket.IO | ver P3.4 |

**Padrão sugerido** (fazer a V2 e a V3 bem feitas primeiro e copiar o molde para as outras):
```ts
const [isLoading, setIsLoading] = useState<boolean>(true)
const [error, setError] = useState<string>("")
const [data, setData] = useState<Paginated<User> | null>(null)
```

## P3.4 — V9 Chat (itens 4 e 10) · 12/12 (integrar com a Sirlande)
1. `const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null)`.
2. No `useEffect`: `io({ withCredentials: true })` (o cookie vai sozinho no handshake). A limpeza faz `socket.disconnect()` e remove os listeners.
3. **Seletor de sala:** só os cursos de `listMyCourses()`. Ao escolher, `emit("chat:join", { roomId })`.
4. **Exibir:**
   - quem está online (`chat:online`);
   - as mensagens (`chat:message`);
   - "fulano está digitando…" (`chat:typing`, some depois de cerca de 2 s com `setTimeout` limpo);
   - o erro (`chat:error` e `connect_error`).
5. **Input:**
   - `onChange` emite `chat:typing` (com throttle simples);
   - `handleSend` emite `chat:message` com `{ roomId, text }`;
   - **nunca** enviar `userId` ou nome.
6. `useRef` na lista para **rolar até o fim** a cada nova mensagem.

**Verificar (CA6):** duas abas (uma normal e uma anônima, com usuários diferentes matriculados no mesmo curso) → a mensagem e "digitando…" aparecem nas duas.

## P3.5 — Verificação final (itens 9 e 10) · 13/12
```sh
cd src && npx tsc --noEmit                                         # 0 erros
grep -rnE ":\s*any\b|as any|<any>" resources/js                    # vazio
grep -rnE "require\(|module\.exports|\belse\b|\bvar\b" resources/js # vazio
```
- **Roteiro manual ou Playwright** nas 9 views:
  - login → V2 (MISS e depois HIT ao recarregar) → V3 edita → V4 sobe a foto → V5 e V6 CRUD → V7 matricula → V8 busca "alcie" → V9 conversa em duas abas;
  - apagar o cookie no DevTools e navegar → volta ao login.
- Prints das telas para o README, entregues ao Gabriel.

## Checklist de pronto da Parte 3
- [ ] Tipos para cada entidade, derivados com `Omit`/`Pick`/`Partial`.
- [ ] `Paginated<T>`, `useAxios<T>`, `useDebounce<T>` e `createCrudApi<T, TCreate>`.
- [ ] Eventos do Socket.IO tipados nas duas interfaces.
- [ ] Um único cliente Axios com `withCredentials`; 401 apaga o cookie e volta ao login; token **só** no cookie (nunca em `localStorage` ou `sessionStorage`).
- [ ] As 9 views com os 3 estados e o `Header` com Sair.
- [ ] `tsc --noEmit` limpo; zero `any`, `require`, `else` e `var`.
- [ ] Vite com `root: 'resources'`, uma entrada por view, build dentro do Docker, `public/` fora do git.
