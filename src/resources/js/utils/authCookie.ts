// O token vive SÓ no cookie auth_token (nunca no armazenamento do navegador)
export const AUTH_COOKIE = "auth_token"
export const LOGIN_PATH = "/login"

export const saveAuthCookie = (token: string): void => {
    document.cookie = `${AUTH_COOKIE}=${token}; path=/; max-age=86400; SameSite=Strict`
}

export const clearAuthCookie = (): void => {
    document.cookie = `${AUTH_COOKIE}=; path=/; max-age=0; SameSite=Strict`
}

export const hasAuthCookie = (): boolean =>
    document.cookie
        .split(";")
        .map((part) => part.trim())
        .some((part) => part.startsWith(`${AUTH_COOKIE}=`) && part.length > AUTH_COOKIE.length + 1)

export const redirectToLogin = (): void => {
    window.location.href = LOGIN_PATH
}

export const logout = (): void => {
    clearAuthCookie()
    redirectToLogin()
}
