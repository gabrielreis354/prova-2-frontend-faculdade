import type { ReactNode } from "react"

export type Column<T> = {
    header: string
    render: (row: T) => ReactNode
}

type TableProps<T extends { id: number }> = {
    rows: T[]
    columns: Column<T>[]
    emptyText?: string
    actions?: (row: T) => ReactNode
}

// Tabela genérica: as colunas sabem ler qualquer T, e a linha usa o id como key
export const Table = <T extends { id: number }>({ rows, columns, emptyText = "Nenhum registro.", actions }: TableProps<T>) => {
    if (rows.length === 0) return <p className="text-secondary">{emptyText}</p>

    return (
        <div className="table-responsive">
            <table className="table table-striped table-hover align-middle">
                <thead>
                    <tr>
                        {columns.map(({ header }) => <th key={header}>{header}</th>)}
                        {actions && <th className="text-end">Ações</th>}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.id}>
                            {columns.map(({ header, render }) => <td key={header}>{render(row)}</td>)}
                            {actions && <td className="text-end text-nowrap">{actions(row)}</td>}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}
