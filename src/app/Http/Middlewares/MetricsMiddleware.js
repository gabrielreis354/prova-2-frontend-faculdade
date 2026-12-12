import { httpDuration } from '../../../utils/metrics.js'

const segmentsOf = (path) => path.split('/').filter(Boolean)

/**
 * O PADRÃO da rota (/courses/:id), nunca a URL com ids: cada valor novo de label vira uma série no Prometheus.
 * request.route só traz o trecho do router interno ("/:id") e, quando a rota termina em erro, o Express já apagou
 * o baseUrl: por isso o começo ("/courses") sai da própria URL, que tem os mesmos segmentos do padrão.
 */
const routeOf = ({ route, originalUrl }) => {
    if (!route) {
        return 'outras'
    }

    const pattern = segmentsOf(route.path)
    const url = segmentsOf(originalUrl.split('?')[0].toLowerCase())
    const prefix = url.slice(0, url.length - pattern.length)

    return `/${[...prefix, ...pattern].join('/')}`
}

/** Mede a duração de cada requisição e guarda no histograma (method, route, status) */
export default function MetricsMiddleware(request, response, next) {
    const stopTimer = httpDuration.startTimer()

    response.on('finish', () => {
        stopTimer({ method: request.method, route: routeOf(request), status: response.statusCode })
    })

    return next()
}
