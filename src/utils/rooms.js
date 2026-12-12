/** Nomes das salas do Socket.IO: a sala do chat é um curso; a do usuário junta todas as abas dele */
const CHAT_PREFIX = 'chat:'

export const chatRoom = (roomId) => `${CHAT_PREFIX}${roomId}`
export const userRoom = (userId) => `user:${userId}`
export const isChatRoom = (room) => room.startsWith(CHAT_PREFIX)
export const roomIdOf = (room) => Number(room.slice(CHAT_PREFIX.length))
