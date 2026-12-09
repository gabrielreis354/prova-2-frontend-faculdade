import { useEffect, useState } from "react"
import type { ChangeEvent } from "react"
import { isCancel } from "axios"
import { searchUsers } from "../api/userApi"
import { ErrorMessage, Loading } from "../components/Feedback"
import { Page } from "../components/Page"
import { Table } from "../components/Table"
import type { Column } from "../components/Table"
import { useDebounce } from "../hooks/useDebounce"
import type { Paginated, User } from "../types/models"
import { getErrorMessage } from "../utils/getErrorMessage"
import { mountPage } from "../utils/mountPage"

const MIN_CHARS = 2

const COLUMNS: Column<User>[] = [
    { header: "Nome", render: ({ name }) => name },
    { header: "E-mail", render: ({ email }) => email },
]

// V8: busca de usuários (Elasticsearch) com debounce de 300 ms
const SearchView = () => {
    const [query, setQuery] = useState<string>("")
    const [result, setResult] = useState<Paginated<User> | null>(null)
    const [isLoading, setIsLoading] = useState<boolean>(false)
    const [error, setError] = useState<string>("")
    const debouncedQuery = useDebounce(query.trim(), 300)

    // A cada termo "parado", busca; a limpeza cancela a busca anterior (sem resultado fora de ordem)
    useEffect(() => {
        if (debouncedQuery.length < MIN_CHARS) {
            setResult(null)
            setError("")
            setIsLoading(false)
            return
        }

        const controller = new AbortController()

        const load = async () => {
            setIsLoading(true)
            setError("")
            try {
                setResult(await searchUsers(debouncedQuery, 1, 20, controller.signal))
            } catch (err) {
                if (isCancel(err)) return
                setError(getErrorMessage(err, "Não foi possível buscar agora."))
            }
            setIsLoading(false)
        }

        load()
        return () => controller.abort()
    }, [debouncedQuery])

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)

    const isEmpty = debouncedQuery.length < MIN_CHARS
    const hasResults = !isLoading && !error && result !== null

    return (
        <>
            <div className="input-group mb-3">
                <span className="input-group-text"><i className="fa-solid fa-magnifying-glass" /></span>
                <input
                    type="search"
                    className="form-control"
                    placeholder="Nome ou e-mail (ex.: alice)"
                    value={query}
                    onChange={handleChange}
                    autoFocus
                />
            </div>

            {isEmpty && <p className="text-secondary">Digite pelo menos {MIN_CHARS} letras para buscar.</p>}
            {isLoading && <Loading label={`Buscando "${debouncedQuery}"...`} />}
            <ErrorMessage message={error} />

            {hasResults && (
                <>
                    <p className="small text-secondary">{result.total} resultado(s) para "{debouncedQuery}"</p>
                    <Table rows={result.data} columns={COLUMNS} emptyText="Ninguém encontrado." />
                </>
            )}
        </>
    )
}

mountPage(<Page title="Busca de usuários"><SearchView /></Page>)
