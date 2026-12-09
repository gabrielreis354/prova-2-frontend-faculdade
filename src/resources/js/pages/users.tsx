import { useEffect, useState } from "react"
import { isCancel } from "axios"
import { listUsers } from "../api/userApi"
import { ErrorMessage, Loading } from "../components/Feedback"
import { Page } from "../components/Page"
import { Pagination } from "../components/Pagination"
import { Table } from "../components/Table"
import type { Column } from "../components/Table"
import type { CacheStatus, Paginated, User } from "../types/models"
import { getErrorMessage } from "../utils/getErrorMessage"
import { mountPage } from "../utils/mountPage"

const LIMIT = 10

const COLUMNS: Column<User>[] = [
    { header: "#", render: ({ id }) => id },
    { header: "Nome", render: ({ name }) => name },
    { header: "E-mail", render: ({ email }) => email },
    { header: "Foto", render: ({ picture }) => picture ?? "sem foto" },
]

const CacheBadge = ({ cache }: { cache: CacheStatus }) => {
    const isHit = cache === "HIT"
    const badgeClass = isHit ? "text-bg-success" : "text-bg-warning"
    const title = isHit ? "Veio do Redis" : "Veio do Postgres (e foi para o Redis)"

    return <span className={`badge ${badgeClass}`} title={title}>cache: {cache}</span>
}

// V2: diretório de usuários paginado, com o selo HIT/MISS do cache
const UsersView = () => {
    const [currentPage, setCurrentPage] = useState<number>(1)
    const [data, setData] = useState<Paginated<User> | null>(null)
    const [cache, setCache] = useState<CacheStatus | null>(null)
    const [error, setError] = useState<string>("")
    const [isLoading, setIsLoading] = useState<boolean>(true)

    useEffect(() => {
        const controller = new AbortController()

        const load = async () => {
            setIsLoading(true)
            setError("")
            try {
                const { page, cache: cacheStatus } = await listUsers(currentPage, LIMIT, controller.signal)
                setData(page)
                setCache(cacheStatus)
            } catch (err) {
                if (isCancel(err)) return
                setError(getErrorMessage(err, "Não foi possível carregar os usuários."))
            }
            setIsLoading(false)
        }

        load()
        return () => controller.abort()
    }, [currentPage])

    const handleChangePage = (page: number) => setCurrentPage(page)

    return (
        <>
            <div className="d-flex align-items-center gap-2 mb-3">
                <span className="text-secondary">Diretório de usuários</span>
                {cache && <CacheBadge cache={cache} />}
            </div>

            <ErrorMessage message={error} />
            {isLoading && <Loading label="Carregando usuários..." />}

            {data && !isLoading && <Table rows={data.data} columns={COLUMNS} emptyText="Nenhum usuário cadastrado." />}
            {data && <Pagination page={data} isLoading={isLoading} onChange={handleChangePage} />}
        </>
    )
}

mountPage(<Page title="Usuários"><UsersView /></Page>)
