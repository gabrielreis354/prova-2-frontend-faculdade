const DEFAULT_LIMIT = 10
const MAX_LIMIT = 50

/** Lê ?page= e ?limit= da query, com padrão e teto (valor inválido vira o padrão) */
export function readPagination(query) {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
    const limit = Math.min(MAX_LIMIT, Math.max(1, Number.parseInt(query.limit, 10) || DEFAULT_LIMIT))

    return { page, limit }
}

/**
 * Lista paginada no formato da prova: { page, limit, total, next, data }.
 * next é o número da próxima página, ou null quando acabou.
 */
export default async function paginate(Model, { page, limit, ...options }) {
    const { rows, count } = await Model.findAndCountAll({
        ...options,
        limit,
        offset: (page - 1) * limit,
        distinct: true
    })

    return {
        page,
        limit,
        total: count,
        next: page * limit < count ? page + 1 : null,
        data: rows
    }
}
