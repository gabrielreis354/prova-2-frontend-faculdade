import { useEffect, useState } from "react"
import type { ChangeEvent } from "react"
import { courseApi } from "../api/createCrudApi"
import { enroll, listMyCourses } from "../api/enrollmentApi"
import { ErrorMessage, Loading, SuccessMessage } from "../components/Feedback"
import { Page } from "../components/Page"
import type { Course } from "../types/models"
import { getErrorMessage } from "../utils/getErrorMessage"
import { mountPage } from "../utils/mountPage"

// O exemplo da 8.1 do briefing: marca/desmarca sem mutar o array
const toggleCourse = (selectedIds: number[], courseId: number): number[] => {
    const isSelected = selectedIds.includes(courseId)
    if (isSelected) {
        return selectedIds.filter((id) => id !== courseId)
    }
    return [...selectedIds, courseId]
}

// V7: matrícula (N×N usuário ↔ curso)
const EnrollmentView = () => {
    const [courses, setCourses] = useState<Course[]>([])
    const [selectedIds, setSelectedIds] = useState<number[]>([])
    const [isLoading, setIsLoading] = useState<boolean>(true)
    const [isSaving, setIsSaving] = useState<boolean>(false)
    const [error, setError] = useState<string>("")
    const [success, setSuccess] = useState<string>("")

    // Duas chamadas independentes: vão juntas com Promise.all
    useEffect(() => {
        const load = async () => {
            try {
                const [allCourses, myCourses] = await Promise.all([courseApi.listAll(), listMyCourses()])
                setCourses(allCourses)
                setSelectedIds(myCourses.map(({ id }) => id))
            } catch (err) {
                setError(getErrorMessage(err, "Não foi possível carregar os cursos."))
            }
            setIsLoading(false)
        }

        load()
    }, [])

    const handleToggle = (event: ChangeEvent<HTMLInputElement>) => {
        const courseId = Number(event.target.value)
        setSelectedIds((current) => toggleCourse(current, courseId))
        setSuccess("")
    }

    const handleSave = async () => {
        setIsSaving(true)
        setError("")
        setSuccess("")
        try {
            const saved = await enroll({ courseIds: selectedIds })
            setSelectedIds(saved.map(({ id }) => id))
            setSuccess(`Matrícula salva: ${saved.length} curso(s).`)
        } catch (err) {
            setError(getErrorMessage(err, "Não foi possível salvar a matrícula."))
        }
        setIsSaving(false)
    }

    if (isLoading) return <Loading label="Carregando cursos..." />

    return (
        <>
            <ErrorMessage message={error} />
            <SuccessMessage message={success} />

            {courses.length === 0 && !error && <p className="text-secondary">Nenhum curso cadastrado ainda.</p>}

            <div className="list-group mb-3">
                {courses.map(({ id, name, professor }) => (
                    <label key={id} className="list-group-item d-flex align-items-center gap-2">
                        <input
                            type="checkbox"
                            className="form-check-input m-0"
                            value={id}
                            checked={selectedIds.includes(id)}
                            onChange={handleToggle}
                            disabled={isSaving}
                        />
                        <span className="flex-grow-1">{name}</span>
                        <small className="text-secondary">{professor}</small>
                    </label>
                ))}
            </div>

            <button type="button" className="btn btn-primary" onClick={handleSave} disabled={isSaving || courses.length === 0}>
                {isSaving ? "Salvando..." : `Salvar matrícula (${selectedIds.length})`}
            </button>
        </>
    )
}

mountPage(<Page title="Minha matrícula"><EnrollmentView /></Page>)
