import { useEffect } from "react"
import { hasAuthCookie, redirectToLogin } from "../utils/authCookie"

/**
 * Sem token, sem tela: se não existe o cookie auth_token, manda para o login.
 * Token expirado ou inválido é pego pelo interceptor do _clientApi (401).
 */
export const useAuthGuard = (): boolean => {
    const isAuthenticated = hasAuthCookie()

    useEffect(() => {
        if (isAuthenticated) return
        redirectToLogin()
    }, [isAuthenticated])

    return isAuthenticated
}
