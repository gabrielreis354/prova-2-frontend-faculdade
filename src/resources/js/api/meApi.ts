import clientApi from "./_clientApi"
import type { User, UserUpdate } from "../types/models"

// API Contextual: o usuário vem SEMPRE do token (cookie), nunca de um id mandado pelo cliente

export const getMe = async (): Promise<User> => {
    const { data } = await clientApi.get<User>("/me")
    return data
}

export const updateMe = async (body: UserUpdate): Promise<User> => {
    const { data } = await clientApi.put<User>("/me", body)
    return data
}

export const uploadPicture = async (file: File): Promise<User> => {
    const formData = new FormData()
    formData.append("picture", file)
    const { data } = await clientApi.post<User>("/me/picture", formData)
    return data
}

// A imagem é protegida pelo cookie: baixa como blob e a tela cria a URL local
export const getPictureBlob = async (signal?: AbortSignal): Promise<Blob> => {
    const { data } = await clientApi.get<Blob>("/me/picture", { responseType: "blob", signal })
    return data
}
