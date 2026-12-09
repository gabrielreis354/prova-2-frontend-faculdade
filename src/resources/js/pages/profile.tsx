import { useEffect, useRef, useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import { updateMe } from "../api/meApi"
import { useAxios } from "../hooks/useAxios"
import { ErrorMessage, Loading, SuccessMessage } from "../components/Feedback"
import { Page } from "../components/Page"
import type { User, UserUpdate } from "../types/models"
import { getErrorMessage } from "../utils/getErrorMessage"
import { mountPage } from "../utils/mountPage"

type ProfileForm = Required<UserUpdate>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// V3: os dados do PRÓPRIO usuário (GET/PUT /me: o id vem do token, nunca do cliente)
const ProfileView = () => {
    const [user, setUser] = useState<User | null>(null)
    const [form, setForm] = useState<ProfileForm>({ name: "", email: "" })
    const [isSaving, setIsSaving] = useState<boolean>(false)
    const [error, setError] = useState<string>("")
    const [success, setSuccess] = useState<string>("")
    const nameInputRef = useRef<HTMLInputElement>(null)

    // GET /me pelo hook genérico useAxios<T> (cancela a requisição na limpeza do efeito)
    const { data: me, error: loadError, isLoading } = useAxios<User>("/me")

    // Chegou o usuário: preenche o formulário controlado
    useEffect(() => {
        if (!me) return
        const { name, email } = me
        setUser(me)
        setForm({ name, email })
    }, [me])

    // Quando o formulário aparece, o foco vai para o primeiro campo
    useEffect(() => {
        if (isLoading) return
        nameInputRef.current?.focus()
    }, [isLoading])

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = event.target
        setForm((current) => ({ ...current, [name]: value }))
        setSuccess("")
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setError("")
        setSuccess("")

        const name = form.name.trim()
        const email = form.email.trim()
        if (name.length < 2) {
            setError("O nome precisa ter pelo menos 2 letras.")
            nameInputRef.current?.focus()
            return
        }
        if (!EMAIL_PATTERN.test(email)) {
            setError("Informe um e-mail válido.")
            return
        }

        setIsSaving(true)
        try {
            const updated = await updateMe({ name, email })
            setUser(updated)
            setForm({ name: updated.name, email: updated.email })
            setSuccess("Perfil atualizado com sucesso!")
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível salvar o perfil."))
        }
        setIsSaving(false)
    }

    if (isLoading) return <Loading label="Carregando perfil..." />

    const courseCount = user?.courses?.length ?? 0
    const addressCount = user?.addresses?.length ?? 0

    return (
        <div className="row g-4">
            <form className="col-md-7 d-flex flex-column gap-3" onSubmit={handleSubmit} noValidate>
                <ErrorMessage message={error || loadError} />
                <SuccessMessage message={success} />

                <div>
                    <label className="form-label" htmlFor="name">Nome</label>
                    <input id="name" name="name" ref={nameInputRef} className="form-control" value={form.name} onChange={handleChange} />
                </div>
                <div>
                    <label className="form-label" htmlFor="email">E-mail</label>
                    <input id="email" name="email" type="email" className="form-control" value={form.email} onChange={handleChange} />
                </div>

                <div>
                    <button type="submit" className="btn btn-primary" disabled={isSaving || !user}>
                        {isSaving ? "Salvando..." : "Salvar"}
                    </button>
                </div>
            </form>

            {user && (
                <aside className="col-md-5">
                    <div className="card card-body">
                        <p className="mb-1"><strong>ID:</strong> {user.id}</p>
                        <p className="mb-1"><strong>Foto:</strong> {user.picture ?? "sem foto"}</p>
                        <p className="mb-1"><strong>Endereços:</strong> {addressCount}</p>
                        <p className="mb-0"><strong>Cursos:</strong> {courseCount}</p>
                    </div>
                </aside>
            )}
        </div>
    )
}

mountPage(<Page title="Meu perfil"><ProfileView /></Page>)
