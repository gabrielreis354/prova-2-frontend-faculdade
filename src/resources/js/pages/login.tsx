import { useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import { login, register } from "../api/authApi"
import { ErrorMessage, SuccessMessage } from "../components/Feedback"
import type { UserCreate } from "../types/models"
import { saveAuthCookie } from "../utils/authCookie"
import { getErrorMessage } from "../utils/getErrorMessage"
import { mountPage } from "../utils/mountPage"
import { AxiosError } from "axios"

type Mode = "login" | "register"

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD = 6
const EMPTY_FORM: UserCreate = { name: "", email: "", password: "" }

// Validação ANTES de enviar: devolve a mensagem do primeiro problema ou "" se está tudo certo
const validate = ({ name, email, password }: UserCreate, mode: Mode): string => {
    if (mode === "register" && name.trim().length < 2) return "Informe o seu nome."
    if (!EMAIL_PATTERN.test(email)) return "Informe um e-mail válido."
    if (password.length < MIN_PASSWORD) return `A senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.`
    return ""
}

const loginErrorMessage = (error: unknown): string => {
    const isUnauthorized = error instanceof AxiosError && error.response?.status === 401
    if (isUnauthorized) return "E-mail ou senha incorretos."
    return getErrorMessage(error, "Não foi possível entrar. Tente novamente.")
}

const LoginView = () => {
    const [mode, setMode] = useState<Mode>("login")
    const [form, setForm] = useState<UserCreate>(EMPTY_FORM)
    const [error, setError] = useState<string>("")
    const [success, setSuccess] = useState<string>("")
    const [isLoading, setIsLoading] = useState<boolean>(false)
    const isRegister = mode === "register"

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = event.target
        setForm((current) => ({ ...current, [name]: value }))
    }

    const handleToggleMode = () => {
        setMode(isRegister ? "login" : "register")
        setError("")
        setSuccess("")
    }

    const handleLogin = async () => {
        const { email, password } = form
        const { token } = await login({ email, password })
        saveAuthCookie(token)
        window.location.href = "/users"
    }

    const handleRegister = async () => {
        const { name } = await register({ ...form, name: form.name.trim() })
        setSuccess(`Conta criada, ${name}! Agora é só entrar.`)
        setMode("login")
        setForm((current) => ({ ...current, password: "" }))
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setError("")
        setSuccess("")

        const validationError = validate(form, mode)
        if (validationError) {
            setError(validationError)
            return
        }

        setIsLoading(true)
        try {
            await (isRegister ? handleRegister() : handleLogin())
        } catch (err) {
            setError(isRegister ? getErrorMessage(err, "Não foi possível criar a conta.") : loginErrorMessage(err))
        }
        setIsLoading(false)
    }

    const title = isRegister ? "Criar conta" : "Entrar"
    const submitLabel = isLoading ? "Enviando..." : title
    const toggleLabel = isRegister ? "Já tenho conta: entrar" : "Não tem conta? Criar conta"

    return (
        <main className="container d-flex justify-content-center align-items-center flex-grow-1 py-5">
            <form className="card shadow-sm w-100" style={{ maxWidth: 420 }} onSubmit={handleSubmit} noValidate>
                <div className="card-body d-flex flex-column gap-3 p-4">
                    <h1 className="h4 text-center m-0">
                        <i className="fa-solid fa-graduation-cap me-2 text-primary" />{title}
                    </h1>

                    <ErrorMessage message={error} />
                    <SuccessMessage message={success} />

                    {isRegister && (
                        <div>
                            <label className="form-label" htmlFor="name">Nome</label>
                            <input id="name" name="name" className="form-control" value={form.name} onChange={handleChange} autoComplete="name" />
                        </div>
                    )}

                    <div>
                        <label className="form-label" htmlFor="email">E-mail</label>
                        <input id="email" name="email" type="email" className="form-control" value={form.email} onChange={handleChange} autoComplete="email" autoFocus />
                    </div>

                    <div>
                        <label className="form-label" htmlFor="password">Senha</label>
                        <input id="password" name="password" type="password" className="form-control" value={form.password} onChange={handleChange} autoComplete={isRegister ? "new-password" : "current-password"} />
                    </div>

                    <button type="submit" className="btn btn-primary" disabled={isLoading}>{submitLabel}</button>
                    <button type="button" className="btn btn-link" onClick={handleToggleMode} disabled={isLoading}>{toggleLabel}</button>
                </div>
            </form>
        </main>
    )
}

mountPage(<LoginView />)
