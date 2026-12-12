import { createEvent } from '../../../utils/event.js'
import { chatRoom, isChatRoom } from '../../../utils/rooms.js'
import CourseService from '../../Services/CourseService.js'

/**
 * Entrar na sala de um curso: só quem é matriculado (N×N), conferido no Service com o userId do token.
 * Um socket fica em uma sala por vez. Todos da sala recebem a lista de quem está online (chat:online).
 */
export default createEvent({
    name: 'chat:join',
    handle: async (payload, { socket }) => {
        const roomId = Number(payload?.roomId)

        if (!Number.isInteger(roomId) || roomId < 1) {
            socket.emit('chat:error', { error: 'Sala inválida' })
            return
        }

        // Trocou de sala de novo antes de a consulta voltar? Vale só o último pedido
        socket.data.requestedRoomId = roomId
        const isEnrolled = await CourseService.isEnrolled(socket.data.userId, roomId)

        if (socket.data.requestedRoomId !== roomId) {
            return
        }

        for (const room of [...socket.rooms].filter(isChatRoom)) {
            socket.leave(room)
        }

        if (!isEnrolled) {
            socket.emit('chat:error', { error: 'Você não está matriculado neste curso' })
            return
        }

        socket.join(chatRoom(roomId))
    }
})
