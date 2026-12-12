import { ZodError } from 'zod'

/** Último middleware: transforma os erros dos Services e da validação em respostas JSON */
export default function ErrorMiddleware(error, request, response, next) {
    if (error instanceof ZodError) {
        return response.status(400).json({ error: error.issues[0].message })
    }

    if (error.name === 'HttpError') {
        return response.status(error.status).json({ error: error.message })
    }

    console.error(error)

    return response.status(500).json({ error: 'Erro interno do servidor' })
}
