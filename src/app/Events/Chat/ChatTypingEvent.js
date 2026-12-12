import { createEvent } from '../../../utils/event.js'
import { chatRoom } from '../../../utils/rooms.js'

/** "Fulano está digitando": efêmero, não grava nada e não volta para quem está digitando */
export default createEvent({
    name: 'chat:typing',
    handle: async (payload, { socket, notify }) => {
        const roomId = Number(payload?.roomId)

        if (!socket.rooms.has(chatRoom(roomId))) {
            return
        }

        const { userId, userName } = socket.data

        await notify('chat:typing', { roomId, userId, userName }, { exceptUserId: userId })
    }
})
