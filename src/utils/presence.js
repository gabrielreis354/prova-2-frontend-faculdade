import { randomUUID } from 'node:crypto'
import { chatRoom, isChatRoom, roomIdOf } from './rooms.js'

const HEARTBEAT_MS = 5000
const EXPIRES_MS = 15000

/** Um usuário com duas abas abertas aparece uma vez só */
const uniqueById = (users) => [...new Map(users.map((user) => [user.id, user])).values()]

/**
 * Quem está online em cada sala, COMPARTILHADO entre as réplicas do websocket.
 * Cada réplica só conhece os sockets dela: publica a própria lista no exchange e guarda a das outras; a lista
 * da sala é a união. Réplica que cai some sozinha: sem batimento por 15 s, a lista dela expira.
 * Os Events não sabem que a presença existe: ela observa as entradas e saídas das salas do Socket.IO.
 */
export function createPresence({ io, publish }) {
    const instanceId = randomUUID()
    const byInstance = new Map() // instância → { rooms: { [roomId]: [{ id, name }] }, seenAt }
    const { adapter, sockets } = io.of('/')

    const usersIn = (socketIds) => uniqueById([...socketIds]
        .map((socketId) => sockets.get(socketId))
        .filter(Boolean)
        .map(({ data }) => ({ id: data.userId, name: data.userName })))

    const localRooms = () => Object.fromEntries([...adapter.rooms]
        .filter(([room]) => isChatRoom(room))
        .map(([room, socketIds]) => [roomIdOf(room), usersIn(socketIds)]))

    const announce = (changed = []) => publish({ instance: instanceId, rooms: localRooms(), changed })
        .catch((error) => console.error('Erro ao publicar a presença:', error.message))

    const deliver = (roomId) => {
        const users = uniqueById([...byInstance.values()].flatMap(({ rooms }) => rooms[roomId] ?? []))

        io.to(chatRoom(roomId)).emit('chat:online', { roomId: Number(roomId), users })
    }

    const dropExpired = () => {
        for (const [instance, { rooms, seenAt }] of byInstance) {
            if (Date.now() - seenAt <= EXPIRES_MS) {
                continue
            }

            byInstance.delete(instance)
            Object.keys(rooms).forEach(deliver)
        }
    }

    const handleRoomChange = (room) => {
        if (isChatRoom(room)) {
            announce([roomIdOf(room)])
        }
    }

    adapter.on('join-room', handleRoomChange)
    adapter.on('leave-room', handleRoomChange)

    setInterval(() => {
        announce()
        dropExpired()
    }, HEARTBEAT_MS)

    /** Chegou a lista de uma réplica (inclusive a nossa, que volta pelo exchange) */
    const receive = ({ instance, rooms, changed }) => {
        const isKnown = byInstance.has(instance)
        byInstance.set(instance, { rooms, seenAt: Date.now() })

        const affected = isKnown ? changed : Object.keys(rooms)
        affected.forEach(deliver)
    }

    return { receive }
}
