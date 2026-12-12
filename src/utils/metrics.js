import { Registry, Histogram, Counter, collectDefaultMetrics } from 'prom-client'

/**
 * Métricas deste processo (nodeweb ou nodewebsocket), no formato que o Prometheus lê (GET /metrics).
 * O processo só EXPÕE os números; quem busca (pull) e guarda é o Prometheus, quem desenha é o Grafana.
 */
export const register = new Registry()

// Métricas do próprio processo Node: memória, CPU, event loop
collectDefaultMetrics({ register })

// Duração de cada requisição HTTP: o histograma guarda a contagem por faixa de tempo (buckets),
// e é daí que o Grafana calcula o p95
export const httpDuration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duração das requisições HTTP em segundos',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
    registers: [register]
})

// Cache das listagens (CacheService): acertos e erros
export const cacheHits = new Counter({
    name: 'cache_hits_total',
    help: 'Leituras respondidas pelo cache (Redis)',
    registers: [register]
})

export const cacheMisses = new Counter({
    name: 'cache_misses_total',
    help: 'Leituras que não estavam no cache e foram ao Postgres',
    registers: [register]
})

// Jobs entregues ao RabbitMQ por ESTE processo
export const jobsDispatched = new Counter({
    name: 'jobs_dispatched_total',
    help: 'Jobs despachados para as filas, por Job',
    labelNames: ['job'],
    registers: [register]
})
