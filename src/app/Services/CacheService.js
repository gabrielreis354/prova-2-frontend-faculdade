import redis from '../../database/connections/redis.js'
import { cacheHits, cacheMisses } from '../../utils/metrics.js'

const DEFAULT_TTL_SECONDS = 60

// O cache é opcional: se o Redis cair, a API responde direto do Postgres
const withoutFailing = async (action) => {
    try {
        return await action()
    } catch (error) {
        console.error('Cache ignorado:', error.message)

        return null
    }
}

/** Cache-aside: lê do Redis; se não achar, busca na fonte e guarda com TTL */
export default {
    async remember(key, fetchData, ttlSeconds = DEFAULT_TTL_SECONDS) {
        const cached = await withoutFailing(() => redis.get(key))

        if (cached) {
            cacheHits.inc()

            return { data: JSON.parse(cached), isHit: true }
        }

        cacheMisses.inc()

        const data = await fetchData()
        await withoutFailing(() => redis.set(key, JSON.stringify(data), ttlSeconds))

        return { data, isHit: false }
    },

    /** Invalida todas as páginas de uma listagem (ex.: "users:list") */
    async forget(prefix) {
        await withoutFailing(() => redis.delByPrefix(prefix))
    }
}
