import type { Paginated } from "../types/models"

type PaginationProps<T> = {
    page: Paginated<T>
    isLoading: boolean
    onChange: (page: number) => void
}

// "Anterior" e "Próxima": a próxima vem do campo next da API (null = última página)
export const Pagination = <T,>({ page, isLoading, onChange }: PaginationProps<T>) => {
    const { page: current, limit, total, next } = page
    const totalPages = Math.max(1, Math.ceil(total / limit))
    const isFirst = current <= 1

    const handlePreviousPage = () => onChange(current - 1)
    const handleNextPage = () => onChange(next ?? current)

    return (
        <div className="d-flex align-items-center justify-content-between gap-2">
            <button type="button" className="btn btn-outline-primary btn-sm" disabled={isFirst || isLoading} onClick={handlePreviousPage}>
                <i className="fa-solid fa-chevron-left me-1" />Anterior
            </button>
            <span className="small text-secondary">Página {current} de {totalPages} · {total} registros</span>
            <button type="button" className="btn btn-outline-primary btn-sm" disabled={next === null || isLoading} onClick={handleNextPage}>
                Próxima<i className="fa-solid fa-chevron-right ms-1" />
            </button>
        </div>
    )
}
