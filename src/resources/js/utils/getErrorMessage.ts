import { AxiosError } from "axios"

type ApiError = { error?: string }

/** Mensagem legível de um erro desconhecido: o campo "error" da API, a mensagem do Error ou o texto padrão. */
export const getErrorMessage = (error: unknown, fallback = "Algo deu errado. Tente novamente."): string => {
    if (error instanceof AxiosError) {
        const data: ApiError | undefined = error.response?.data
        return data?.error ?? fallback
    }

    if (error instanceof Error) return error.message || fallback

    return fallback
}
