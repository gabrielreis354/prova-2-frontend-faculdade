import clientApi from "./_clientApi"
import type { CachedPage, CacheStatus, Paginated, User } from "../types/models"

const toCacheStatus = (header: unknown): CacheStatus => (String(header).toUpperCase() === "HIT" ? "HIT" : "MISS")

// GET /users?page&limit: devolve a página e o selo do cache (cabeçalho X-Cache)
export const listUsers = async (page = 1, limit = 10, signal?: AbortSignal): Promise<CachedPage<User>> => {
    const response = await clientApi.get<Paginated<User>>("/users", { params: { page, limit }, signal })
    return { page: response.data, cache: toCacheStatus(response.headers["x-cache"]) }
}

// GET /search/users?q: busca no Elasticsearch por nome ou e-mail
export const searchUsers = async (q: string, page = 1, limit = 10, signal?: AbortSignal): Promise<Paginated<User>> => {
    const { data } = await clientApi.get<Paginated<User>>("/search/users", { params: { q, page, limit }, signal })
    return data
}
