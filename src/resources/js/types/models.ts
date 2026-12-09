// Models: um tipo para cada entidade, com o que a API realmente devolve (sem password).
// Os corpos de criação e edição são DERIVADOS do Model com utility types, nunca reescritos.

export type Address = {
    id: number
    user_id: number
    name: string
    district: string
    city: string
}

export type Course = {
    id: number
    name: string
    professor: string
}

export type User = {
    id: number
    name: string
    email: string
    picture: string | null
    addresses?: Address[]
    courses?: Course[]
}

// Mensagem do chat como chega pelo websocket (o servidor carimba userId, userName e sentAt)
export type Message = {
    roomId: number
    userId: number
    userName: string
    text: string
    sentAt: string
}

export type UserCreate = Pick<User, "name" | "email"> & { password: string }
export type UserUpdate = Partial<Pick<User, "name" | "email">>
export type AddressCreate = Omit<Address, "id" | "user_id">
export type AddressUpdate = Partial<AddressCreate>
export type CourseCreate = Omit<Course, "id">
export type CourseUpdate = Partial<CourseCreate>

// Login: o corpo vem do UserCreate (só e-mail e senha) e a resposta traz o JWT
export type LoginBody = Pick<UserCreate, "email" | "password">
export type LoginResponse = { token: string }

// Formato padrão de toda listagem paginada da API
export type Paginated<T> = {
    page: number
    limit: number
    total: number
    next: number | null
    data: T[]
}

// Selo do cache (cabeçalho X-Cache das listagens)
export type CacheStatus = "HIT" | "MISS"

export type CachedPage<T> = {
    page: Paginated<T>
    cache: CacheStatus
}

// Matrícula: o front manda só o array de ids e a API substitui as matrículas
export type EnrollBody = { courseIds: number[] }
