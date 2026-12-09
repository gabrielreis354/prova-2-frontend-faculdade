import { useState } from "react"
import type { ReactNode } from "react"
import { EntityForm } from "./EntityForm"
import type { FieldConfig } from "./EntityForm"
import { ErrorMessage, Loading, SuccessMessage } from "./Feedback"
import { Table } from "./Table"
import type { Column } from "./Table"
import { getErrorMessage } from "../utils/getErrorMessage"

type CrudManagerProps<T extends { id: number }, TForm extends Record<string, string>> = {
    rows: T[]
    isLoading: boolean
    loadError: string
    columns: Column<T>[]
    fields: FieldConfig<TForm>[]
    emptyValues: TForm
    emptyText: string
    toForm: (row: T) => TForm
    onCreate: (values: TForm) => Promise<void>
    onUpdate: (id: number, values: TForm) => Promise<void>
    onRemove: (id: number) => Promise<void>
    footer?: ReactNode
}

/**
 * Lista + form genéricos, reaproveitados por endereços (V5) e cursos (V6).
 * A LISTA mora no pai (a página): aqui chegam só os dados e as funções, por props tipadas.
 */
export const CrudManager = <T extends { id: number }, TForm extends Record<string, string>>({
    rows,
    isLoading,
    loadError,
    columns,
    fields,
    emptyValues,
    emptyText,
    toForm,
    onCreate,
    onUpdate,
    onRemove,
    footer,
}: CrudManagerProps<T, TForm>) => {
    const [editingId, setEditingId] = useState<number | null>(null)
    const [editingValues, setEditingValues] = useState<TForm | null>(null)
    const [isSaving, setIsSaving] = useState<boolean>(false)
    const [removingId, setRemovingId] = useState<number | null>(null)
    const [error, setError] = useState<string>("")
    const [success, setSuccess] = useState<string>("")

    const handleCancelEdit = () => {
        setEditingId(null)
        setEditingValues(null)
    }

    const handleEdit = (row: T) => {
        setEditingId(row.id)
        setEditingValues(toForm(row))
        setSuccess("")
    }

    const handleSubmit = async (values: TForm) => {
        setIsSaving(true)
        setError("")
        setSuccess("")
        try {
            await (editingId === null ? onCreate(values) : onUpdate(editingId, values))
            setSuccess(editingId === null ? "Registro criado." : "Registro atualizado.")
            handleCancelEdit()
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível salvar."))
        }
        setIsSaving(false)
    }

    const handleRemove = async (id: number) => {
        if (!window.confirm("Excluir este registro?")) return
        setRemovingId(id)
        setError("")
        setSuccess("")
        try {
            await onRemove(id)
            setSuccess("Registro excluído.")
            if (editingId === id) handleCancelEdit()
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível excluir."))
        }
        setRemovingId(null)
    }

    const renderActions = (row: T) => (
        <div className="btn-group btn-group-sm">
            <button type="button" className="btn btn-outline-primary" onClick={() => handleEdit(row)} disabled={removingId === row.id}>
                <i className="fa-solid fa-pen" /> Editar
            </button>
            <button type="button" className="btn btn-outline-danger" onClick={() => handleRemove(row.id)} disabled={removingId === row.id}>
                <i className="fa-solid fa-trash" /> {removingId === row.id ? "Excluindo..." : "Excluir"}
            </button>
        </div>
    )

    return (
        <>
            <ErrorMessage message={error || loadError} />
            <SuccessMessage message={success} />

            <EntityForm
                fields={fields}
                emptyValues={emptyValues}
                editing={editingValues}
                isSaving={isSaving}
                onSubmit={handleSubmit}
                onCancel={handleCancelEdit}
            />

            {isLoading && <Loading />}
            {!isLoading && <Table rows={rows} columns={columns} emptyText={emptyText} actions={renderActions} />}
            {footer}
        </>
    )
}
