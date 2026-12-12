/**
 * Erro com status HTTP. Os Services lançam; o ErrorMiddleware responde.
 * Assim o Controller não precisa de try/catch nem sabe montar resposta de erro.
 */
export default class HttpError extends Error {
    constructor(status, message) {
        super(message)
        this.name = 'HttpError'
        this.status = status
    }
}
