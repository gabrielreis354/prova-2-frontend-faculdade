import rabbit from '../database/connections/rabbit.js'
import { jobsDispatched } from './metrics.js'

/**
 * Job: a unidade de execução do worker. handle(payload) roda no worker; dispatch(queue, payload) é o que a API,
 * o websocket e os Commands chamam: só publica na fila e segue.
 * A conexão com o RabbitMQ é uma por processo e fica aberta: fechar a cada dispatch derrubaria um envio simultâneo.
 */
export function createJob({ name, handle }) {
    if (!name || typeof name !== 'string') {
        throw new Error('Job precisa receber um name válido.')
    }

    if (typeof handle !== 'function') {
        throw new Error('Job precisa receber um handle(payload) válido.')
    }

    // Começa em 0: sem isso, o Prometheus só veria a série depois do primeiro Job e não o contaria
    jobsDispatched.inc({ job: name }, 0)

    async function dispatch(queue, payload = {}, options = {}) {
        if (!queue) {
            throw new Error('dispatch requer o parâmetro queue.')
        }

        await rabbit.publish(queue, { job: name, payload }, options)
        jobsDispatched.inc({ job: name })
    }

    return { name, handle, dispatch }
}
