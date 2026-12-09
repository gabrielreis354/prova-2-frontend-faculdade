import { useEffect, useState } from "react"
import { courseApi } from "../api/createCrudApi"
import { CrudManager } from "../components/CrudManager"
import type { FieldConfig } from "../components/EntityForm"
import { Page } from "../components/Page"
import { Pagination } from "../components/Pagination"
import type { Column } from "../components/Table"
import type { Course, CourseCreate, Paginated } from "../types/models"
import { getErrorMessage } from "../utils/getErrorMessage"
import { mountPage } from "../utils/mountPage"

const LIMIT = 10
const EMPTY_COURSE: CourseCreate = { name: "", professor: "" }

const FIELDS: FieldConfig<CourseCreate>[] = [
    { name: "name", label: "Curso", placeholder: "Análise e Desenvolvimento de Sistemas" },
    { name: "professor", label: "Professor(a)" },
]

const COLUMNS: Column<Course>[] = [
    { header: "#", render: ({ id }) => id },
    { header: "Curso", render: ({ name }) => name },
    { header: "Professor(a)", render: ({ professor }) => professor },
]

const toForm = ({ name, professor }: Course): CourseCreate => ({ name, professor })

// V6: CRUD de cursos, reaproveitando o MESMO CrudManager (form + tabela genéricos) da V5
const CoursesView = () => {
    const [currentPage, setCurrentPage] = useState<number>(1)
    const [reloadKey, setReloadKey] = useState<number>(0)
    const [data, setData] = useState<Paginated<Course> | null>(null)
    const [isLoading, setIsLoading] = useState<boolean>(true)
    const [error, setError] = useState<string>("")

    useEffect(() => {
        const load = async () => {
            setIsLoading(true)
            setError("")
            try {
                setData(await courseApi.list(currentPage, LIMIT))
            } catch (err) {
                setError(getErrorMessage(err, "Não foi possível carregar os cursos."))
            }
            setIsLoading(false)
        }

        load()
    }, [currentPage, reloadKey])

    // Depois de criar/editar/excluir, recarrega a página atual (o total e o "next" mudam)
    const reload = () => setReloadKey((key) => key + 1)

    const handleCreate = async (values: CourseCreate) => {
        await courseApi.create(values)
        reload()
    }

    const handleUpdate = async (id: number, values: CourseCreate) => {
        await courseApi.update(id, values)
        reload()
    }

    const handleRemove = async (id: number) => {
        await courseApi.remove(id)
        const isLastOnPage = data?.data.length === 1 && currentPage > 1
        if (isLastOnPage) {
            setCurrentPage((page) => page - 1)
            return
        }
        reload()
    }

    const handleChangePage = (page: number) => setCurrentPage(page)

    return (
        <CrudManager<Course, CourseCreate>
            rows={data?.data ?? []}
            isLoading={isLoading}
            loadError={error}
            columns={COLUMNS}
            fields={FIELDS}
            emptyValues={EMPTY_COURSE}
            emptyText="Nenhum curso cadastrado."
            toForm={toForm}
            onCreate={handleCreate}
            onUpdate={handleUpdate}
            onRemove={handleRemove}
            footer={data && <Pagination page={data} isLoading={isLoading} onChange={handleChangePage} />}
        />
    )
}

mountPage(<Page title="Cursos"><CoursesView /></Page>)
