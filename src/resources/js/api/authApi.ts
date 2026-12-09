import clientApi from "./_clientApi"
import type { LoginBody, LoginResponse, User, UserCreate } from "../types/models"

// POST /login (sem cookie): form-urlencoded com URLSearchParams, devolve { token }
export const login = async ({ email, password }: LoginBody): Promise<LoginResponse> => {
    const body = new URLSearchParams({ email, password })
    const { data } = await clientApi.post<LoginResponse>("/login", body)
    return data
}

// POST /users (sem cookie): cria a conta
export const register = async (body: UserCreate): Promise<User> => {
    const { data } = await clientApi.post<User>("/users", body)
    return data
}
