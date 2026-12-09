import { useEffect, useRef, useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import { io } from "socket.io-client"
import type { Socket } from "socket.io-client"
import { listMyCourses } from "../api/enrollmentApi"
import { ErrorMessage, Loading } from "../components/Feedback"
import { Page } from "../components/Page"
import type { ChatErrorPayload, ClientToServerEvents, OnlinePayload, OnlineUser, ServerToClientEvents, TypingPayload } from "../types/chat"
import type { Course, Message } from "../types/models"
import { getErrorMessage } from "../utils/getErrorMessage"
import { mountPage } from "../utils/mountPage"

type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>

const TYPING_HIDE_MS = 2000
const TYPING_THROTTLE_MS = 1000

const formatTime = (sentAt: string): string =>
    new Date(sentAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })

// V9: chat da sala (um curso). Só entra quem é matriculado; o userId vem do token no servidor
const ChatView = () => {
    const [courses, setCourses] = useState<Course[]>([])
    const [isLoadingCourses, setIsLoadingCourses] = useState<boolean>(true)
    const [roomId, setRoomId] = useState<number | null>(null)
    const [isConnected, setIsConnected] = useState<boolean>(false)
    const [messages, setMessages] = useState<Message[]>([])
    const [online, setOnline] = useState<OnlineUser[]>([])
    const [typingName, setTypingName] = useState<string>("")
    const [text, setText] = useState<string>("")
    const [error, setError] = useState<string>("")

    // Referências: o socket e os timers vivem fora do render; a lista é o elemento que rola
    const socketRef = useRef<ChatSocket | null>(null)
    const roomIdRef = useRef<number | null>(null)
    const listRef = useRef<HTMLDivElement>(null)
    const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const lastTypingSentRef = useRef<number>(0)

    // Salas possíveis: só os cursos em que estou matriculado
    useEffect(() => {
        const load = async () => {
            try {
                setCourses(await listMyCourses())
            } catch (err) {
                setError(getErrorMessage(err, "Não foi possível carregar as suas salas."))
            }
            setIsLoadingCourses(false)
        }

        load()
    }, [])

    // Abre o túnel uma vez (o cookie auth_token vai no handshake); a limpeza remove listeners e desconecta
    useEffect(() => {
        const socket: ChatSocket = io({ withCredentials: true })

        const handleConnect = () => {
            setIsConnected(true)
            setError("")
            // Reconectou com uma sala escolhida: entra de novo
            const currentRoom = roomIdRef.current
            if (currentRoom !== null) socket.emit("chat:join", { roomId: currentRoom })
        }
        const handleDisconnect = () => setIsConnected(false)
        const handleConnectError = (err: Error) => setError(`Falha na conexão do chat: ${err.message}`)

        const handleMessage = (message: Message) => {
            if (message.roomId !== roomIdRef.current) return
            setMessages((current) => [...current, message])
            setTypingName("")
        }

        const handleOnline = ({ roomId: room, users }: OnlinePayload) => {
            if (room !== roomIdRef.current) return
            setOnline(users)
        }

        const handleTyping = ({ roomId: room, userName }: TypingPayload) => {
            if (room !== roomIdRef.current) return
            setTypingName(userName)
            if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
            typingTimerRef.current = setTimeout(() => setTypingName(""), TYPING_HIDE_MS)
        }

        const handleChatError = ({ error: message }: ChatErrorPayload) => setError(message)

        socket.on("connect", handleConnect)
        socket.on("disconnect", handleDisconnect)
        socket.on("connect_error", handleConnectError)
        socket.on("chat:message", handleMessage)
        socket.on("chat:online", handleOnline)
        socket.on("chat:typing", handleTyping)
        socket.on("chat:error", handleChatError)
        socketRef.current = socket

        return () => {
            socket.off("connect", handleConnect)
            socket.off("disconnect", handleDisconnect)
            socket.off("connect_error", handleConnectError)
            socket.off("chat:message", handleMessage)
            socket.off("chat:online", handleOnline)
            socket.off("chat:typing", handleTyping)
            socket.off("chat:error", handleChatError)
            socket.disconnect()
            socketRef.current = null
            if (typingTimerRef.current) clearTimeout(typingTimerRef.current)
        }
    }, [])

    // A cada mensagem nova (ou "digitando"), rola a caixa do chat até o fim
    useEffect(() => {
        const list = listRef.current
        if (!list) return
        list.scrollTo({ top: list.scrollHeight, behavior: "smooth" })
    }, [messages, typingName])

    const handleSelectRoom = (event: ChangeEvent<HTMLSelectElement>) => {
        const selected = Number(event.target.value)
        const nextRoom = selected > 0 ? selected : null

        roomIdRef.current = nextRoom
        setRoomId(nextRoom)
        setMessages([])
        setOnline([])
        setTypingName("")
        setError("")

        if (nextRoom === null) return
        socketRef.current?.emit("chat:join", { roomId: nextRoom })
    }

    // Digitando: avisa a sala no máximo 1x por segundo (throttle simples)
    const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => {
        setText(event.target.value)

        const now = Date.now()
        const isThrottled = now - lastTypingSentRef.current < TYPING_THROTTLE_MS
        if (roomId === null || isThrottled) return

        lastTypingSentRef.current = now
        socketRef.current?.emit("chat:typing", { roomId })
    }

    // Enviar: só { roomId, text }. Nunca userId nem nome (o servidor tira do token)
    const handleSend = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const trimmed = text.trim()
        if (!trimmed || roomId === null || !isConnected) return

        socketRef.current?.emit("chat:message", { roomId, text: trimmed })
        setText("")
    }

    if (isLoadingCourses) return <Loading label="Carregando salas..." />

    const currentCourse = courses.find(({ id }) => id === roomId)
    const statusClass = isConnected ? "text-bg-success" : "text-bg-secondary"
    const statusLabel = isConnected ? "conectado" : "conectando..."
    const isSendDisabled = !isConnected || roomId === null

    return (
        <>
            <ErrorMessage message={error} />

            <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                <label className="form-label m-0" htmlFor="room">Sala:</label>
                <select id="room" className="form-select w-auto" value={roomId ?? 0} onChange={handleSelectRoom}>
                    <option value={0}>Escolha um curso</option>
                    {courses.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </select>
                <span className={`badge ${statusClass}`}>{statusLabel}</span>
            </div>

            {courses.length === 0 && (
                <p className="text-secondary">Você não está matriculado em nenhum curso. Faça a <a href="/enrollment">matrícula</a> para entrar numa sala.</p>
            )}

            {currentCourse && (
                <div className="row g-3">
                    <section className="col-md-8">
                        <div className="card">
                            <div className="card-header"><strong>{currentCourse.name}</strong> · {currentCourse.professor}</div>

                            <div ref={listRef} className="card-body" style={{ height: "50vh", overflowY: "auto" }}>
                                {messages.length === 0 && <p className="text-secondary">Nenhuma mensagem ainda. Escreva a primeira.</p>}

                                {messages.map(({ userId, userName, text: body, sentAt }, index) => (
                                    <div key={`${sentAt}-${userId}-${index}`} className="mb-2">
                                        <small className="text-secondary">{userName} · {formatTime(sentAt)}</small>
                                        <div className="rounded-3 px-3 py-2 bg-light" style={{ whiteSpace: "pre-wrap" }}>{body}</div>
                                    </div>
                                ))}

                                {typingName && <p className="small fst-italic text-secondary mb-0">{typingName} está digitando…</p>}
                            </div>

                            <form className="card-footer d-flex gap-2" onSubmit={handleSend}>
                                <input
                                    className="form-control"
                                    value={text}
                                    onChange={handleTextChange}
                                    placeholder="Digite uma mensagem..."
                                    maxLength={500}
                                />
                                <button type="submit" className="btn btn-primary" disabled={isSendDisabled}>Enviar</button>
                            </form>
                        </div>
                    </section>

                    <aside className="col-md-4">
                        <div className="card">
                            <div className="card-header"><strong>Online ({online.length})</strong></div>
                            <ul className="list-group list-group-flush">
                                {online.length === 0 && <li className="list-group-item text-secondary">Ninguém por aqui ainda.</li>}
                                {online.map(({ id, name }) => <li key={id} className="list-group-item">🟢 {name}</li>)}
                            </ul>
                        </div>
                    </aside>
                </div>
            )}
        </>
    )
}

mountPage(<Page title="Chat da sala"><ChatView /></Page>)
