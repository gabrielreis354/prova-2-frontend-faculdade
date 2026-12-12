import jwt from 'jsonwebtoken'
import UserService from '../app/Services/UserService.js'
import parseCookies from './parseCookies.js'

/**
 * Porta de entrada do websocket (io.use): a conexão só abre com o JWT válido do cookie auth_token.
 * O id vem do token e o nome vem do banco: os Events nunca perguntam ao cliente quem ele é.
 */
export default async function socketAuth(socket, next) {
    try {
        const { auth_token: token } = parseCookies(socket.handshake.headers.cookie)
        const { id } = jwt.verify(token, process.env.JWT_SECRET)
        const { name } = await UserService.findById(id)

        socket.data.userId = id
        socket.data.userName = name

        return next()
    } catch (error) {
        console.warn(`Conexão recusada: ${error.message}`)

        return next(new Error('unauthorized'))
    }
}
