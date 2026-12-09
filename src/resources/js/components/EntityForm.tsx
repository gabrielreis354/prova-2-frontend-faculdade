import { useEffect, useRef, useState } from "react"
import type { ChangeEvent, FormEvent } from "react"

export type FieldConfig<TForm> = {
    name: keyof TForm & string
    label: string
    placeholder?: string
}

type EntityFormProps<TForm extends Record<string, string>> = {
    fields: FieldConfig<TForm>[]
    emptyValues: TForm
    editing: TForm | null
    isSaving: boolean
    onSubmit: (values: TForm) => Promise<void>
    onCancel: () => void
}

// Form genérico e controlado (filho): recebe tudo por props tipadas e devolve os valores ao pai.
// O mesmo componente serve para endereços (V5) e cursos (V6).
export const EntityForm = <TForm extends Record<string, string>>({
    fields,
    emptyValues,
    editing,
    isSaving,
    onSubmit,
    onCancel,
}: EntityFormProps<TForm>) => {
    const [values, setValues] = useState<TForm>(editing ?? emptyValues)
    const [validationError, setValidationError] = useState<string>("")
    const firstInputRef = useRef<HTMLInputElement>(null)
    const isEditing = editing !== null

    // Trocou o item em edição (ou voltou para "novo"): recarrega os campos e foca o primeiro
    useEffect(() => {
        setValues(editing ?? emptyValues)
        setValidationError("")
        firstInputRef.current?.focus()
    }, [editing, emptyValues])

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = event.target
        setValues((current) => ({ ...current, [name]: value }))
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        const missing = fields.find(({ name }) => values[name].trim() === "")
        if (missing) {
            setValidationError(`Preencha o campo "${missing.label}".`)
            return
        }

        setValidationError("")
        await onSubmit(values)
        if (isEditing) return
        setValues(emptyValues)
    }

    const idleLabel = isEditing ? "Salvar alterações" : "Adicionar"
    const submitLabel = isSaving ? "Salvando..." : idleLabel

    return (
        <form className="card card-body d-flex flex-column gap-2 mb-4" onSubmit={handleSubmit} noValidate>
            <h2 className="h6 m-0">{isEditing ? "Editar" : "Novo"}</h2>

            <div className="row g-2">
                {fields.map(({ name, label, placeholder }, index) => (
                    <div key={name} className="col-md">
                        <label className="form-label small mb-1" htmlFor={`field-${name}`}>{label}</label>
                        <input
                            id={`field-${name}`}
                            name={name}
                            className="form-control"
                            value={values[name]}
                            placeholder={placeholder ?? label}
                            onChange={handleChange}
                            ref={index === 0 ? firstInputRef : undefined}
                        />
                    </div>
                ))}
            </div>

            {validationError && <div className="text-danger small">{validationError}</div>}

            <div className="d-flex gap-2">
                <button type="submit" className="btn btn-primary btn-sm" disabled={isSaving}>
                    {submitLabel}
                </button>
                {isEditing && (
                    <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onCancel} disabled={isSaving}>
                        Cancelar
                    </button>
                )}
            </div>
        </form>
    )
}
