import type { Message, User } from "./models"

// Quem está online numa sala: só id e nome (derivado do User)
export type OnlineUser = Pick<User, "id" | "name">

export type RoomPayload = { roomId: number }
export type SendMessagePayload = RoomPayload & Pick<Message, "text">
export type OnlinePayload = RoomPayload & { users: OnlineUser[] }
export type TypingPayload = RoomPayload & Pick<Message, "userId" | "userName">
export type ChatErrorPayload = { error: string }

// O que o CLIENTE emite. Nunca manda userId nem nome: o servidor tira do token (cookie no handshake)
export interface ClientToServerEvents {
    "chat:join": (payload: RoomPayload) => void
    "chat:message": (payload: SendMessagePayload) => void
    "chat:typing": (payload: RoomPayload) => void
}

// O que o SERVIDOR emite
export interface ServerToClientEvents {
    "chat:online": (payload: OnlinePayload) => void
    "chat:message": (payload: Message) => void
    "chat:typing": (payload: TypingPayload) => void
    "chat:error": (payload: ChatErrorPayload) => void
}
