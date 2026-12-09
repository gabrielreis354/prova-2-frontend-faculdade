import axios, { AxiosError } from "axios"
import { clearAuthCookie, LOGIN_PATH, redirectToLogin } from "../utils/authCookie"

// O ÚNICO cliente Axios do frontend: tudo passa pelo Nginx em /api e o cookie vai sozinho
const clientApi = axios.create({
    baseURL: "/api",
    withCredentials: true,
})

// 401 (token ausente, inválido ou expirado): apaga o cookie e volta ao login.
// Na própria tela de login o 401 é "senha errada": deixa o erro chegar no formulário.
clientApi.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
        const isUnauthorized = error instanceof AxiosError && error.response?.status === 401
        const isOnLoginPage = window.location.pathname.startsWith(LOGIN_PATH)

        if (isUnauthorized && !isOnLoginPage) {
            clearAuthCookie()
            redirectToLogin()
        }

        return Promise.reject(error)
    }
)

export default clientApi
