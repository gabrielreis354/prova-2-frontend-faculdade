import clientApi from "./_clientApi"
import type { Address, AddressCreate, Course, CourseCreate, Paginated } from "../types/models"

// Algumas rotas devolvem a lista pura (ex.: GET /me/addresses), outras devolvem Paginated<T>
type ListResponse<T> = T[] | Paginated<T>

const toArray = <T>(response: ListResponse<T>): T[] => (Array.isArray(response) ? response : response.data)

/**
 * Peça genérica do grupo: o MESMO código tipado atende qualquer recurso REST.
 * T é o Model (precisa ter id) e TCreate é o corpo de criação derivado dele.
 */
export const createCrudApi = <T extends { id: number }, TCreate>(resource: string) => ({
    list: async (page = 1, limit = 10): Promise<Paginated<T>> => {
        const { data } = await clientApi.get<Paginated<T>>(`/${resource}`, { params: { page, limit } })
        return data
    },

    listAll: async (): Promise<T[]> => {
        const { data } = await clientApi.get<ListResponse<T>>(`/${resource}`, { params: { page: 1, limit: 100 } })
        return toArray(data)
    },

    get: async (id: number): Promise<T> => {
        const { data } = await clientApi.get<T>(`/${resource}/${id}`)
        return data
    },

    create: async (body: TCreate): Promise<T> => {
        const { data } = await clientApi.post<T>(`/${resource}`, body)
        return data
    },

    update: async (id: number, body: Partial<TCreate>): Promise<T> => {
        const { data } = await clientApi.put<T>(`/${resource}/${id}`, body)
        return data
    },

    remove: async (id: number): Promise<void> => {
        await clientApi.delete(`/${resource}/${id}`)
    },
})

export type CrudApi<T extends { id: number }, TCreate> = ReturnType<typeof createCrudApi<T, TCreate>>

export const courseApi = createCrudApi<Course, CourseCreate>("courses")
export const myAddressApi = createCrudApi<Address, AddressCreate>("me/addresses")
