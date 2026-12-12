import { createEvent } from '../../../utils/event.js'
import { chatRoom } from '../../../utils/rooms.js'
import SaveMessageJob from '../../Jobs/SaveMessageJob.js'

const MAX_LENGTH = 500

/**
 * Mensagem na sala. O Event NÃO entrega nada na tela nem grava no banco: publica no exchange (cada servidor
 * websocket entrega aos seus clients) e despacha o SaveMessageJob, que um worker executa.
 */
export default createEvent({
    name: 'chat:message',
    handle: async (payload, { socket, notify }) => {
        const roomId = Number(payload?.roomId)
        const text = String(payload?.text ?? '').trim().slice(0, MAX_LENGTH)

        // Só está na sala quem passou pela conferência de matrícula do chat:join
        if (!socket.rooms.has(chatRoom(roomId))) {
            socket.emit('chat:error', { error: 'Entre na sala antes de enviar mensagens' })
            return
        }

        if (!text) {
            return
        }

        const { userId, userName } = socket.data
        const sentAt = new Date().toISOString()

        await notify('chat:message', { roomId, userId, userName, text, sentAt })
        await SaveMessageJob.dispatch('save-message', { courseId: roomId, userId, text, sentAt })
    }
})
