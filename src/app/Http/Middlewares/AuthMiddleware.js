import jwt from 'jsonwebtoken'

/**
 * Único middleware de autenticação. O token vem SÓ do cookie auth_token.
 * Distingue token ausente, inválido e expirado (sempre 401) e deixa o id do dono em request.userId:
 * é de lá que as rotas /me tiram o usuário, nunca de URL ou corpo.
 */
export default function AuthMiddleware(request, response, next) {
    const token = request.cookies?.auth_token

    if (!token) {
        return response.status(401).json({ error: 'Token ausente' })
    }

    try {
        const { id } = jwt.verify(token, process.env.JWT_SECRET)
        request.userId = id

        return next()
    } catch (error) {
        const message = (error.name === 'TokenExpiredError') ? 'Token expirado' : 'Token inválido'

        return response.status(401).json({ error: message })
    }
}
