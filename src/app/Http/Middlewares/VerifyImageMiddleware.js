import path from 'node:path'

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp']

/** Valida o upload: um único arquivo no campo "picture", com extensão de imagem */
export default function VerifyImageMiddleware(request, response, next) {
    const picture = request.files?.picture

    if (!picture) {
        return response.status(400).json({ error: 'Envie o arquivo no campo "picture"' })
    }

    if (Array.isArray(picture)) {
        return response.status(400).json({ error: 'Envie apenas um arquivo' })
    }

    const extension = path.extname(picture.name).toLowerCase()

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
        return response.status(400).json({ error: `Extensão inválida. Use: ${ALLOWED_EXTENSIONS.join(', ')}` })
    }

    return next()
}
