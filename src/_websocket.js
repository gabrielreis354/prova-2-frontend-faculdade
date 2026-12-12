import { Command } from 'commander'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'
import app from './bootstrap/app.js'
import loadEvents from './utils/loadEvents.js'
import { register } from './utils/metrics.js'
import { createPresence } from './utils/presence.js'
import { chatRoom, userRoom } from './utils/rooms.js'
import socketAuth from './utils/socketAuth.js'
import rabbit from './database/connections/rabbit.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/** Inicializador (variáveis de ambiente e relações dos Models) */
app()

const program = new Command()

program
    .name('websocket')
    .description('Servidor WebSocket: segura as conexões dos clients e distribui eventos pelo RabbitMQ')
    .option('--exchange <exchange>', 'Nome do exchange fanout que este servidor assina')
    .option('--port <port>', 'Porta do servidor WebSocket')
    .parse(process.argv)

const options = program.opts()
const exchange = options.exchange || 'notifications'
const port = Number(options.port || 3001)

const events = await loadEvents(path.join(__dirname, 'app', 'Events'))

if (Object.keys(events).length === 0) {
    console.warn('Atenção: nenhum Event registrado em app/Events')
}

// GET /metrics para o Prometheus, pela data-network. O Nginx só repassa /socket.io/, então o navegador não chega aqui
const handleHttp = async (request, response) => {
    if (request.url !== '/metrics') {
        response.writeHead(404).end()
        return
    }

    const metrics = await register.metrics()
    response.writeHead(200, { 'Content-Type': register.contentType }).end(metrics)
}

const httpServer = createServer(handleHttp)
const io = new Server(httpServer, { serveClient: false })

await rabbit.connect()

const PRESENCE_EVENT = 'presence:instance'

// O Event só enxerga "socket" e "notify": o exchange fica preso aqui, na hora de montar.
// exceptUserId: quem NÃO deve receber (ex.: "digitando" não volta para quem digita)
const notify = (event, payload, { exceptUserId } = {}) => rabbit.notify(exchange, event, { payload, exceptUserId })

const presence = createPresence({
    io,
    publish: (payload) => rabbit.notify(exchange, PRESENCE_EVENT, { payload })
})

// Sem JWT válido no cookie, a conexão nem abre
io.use(socketAuth)

io.on('connection', (socket) => {
    const { userId } = socket.data

    console.log(`Cliente conectado: ${socket.id} (usuário ${userId})`)
    socket.join(userRoom(userId))

    for (const event of Object.values(events)) {
        socket.on(event.name, (payload) => {
            event.handle(payload, { socket, notify }).catch((error) => {
                console.error(`Erro no Event ${event.name}:`, error)
                socket.emit('chat:error', { error: 'Não foi possível concluir. Tente novamente.' })
            })
        })
    }

    socket.on('disconnect', () => console.log(`Cliente saiu: ${socket.id}`))
})

// Volta do exchange: a fila dinâmica DESTE servidor recebe a cópia e ele entrega aos SEUS clients da sala
await rabbit.subscribe(exchange, (event, { payload, exceptUserId }) => {
    if (event === PRESENCE_EVENT) {
        presence.receive(payload)
        return
    }

    io.to(chatRoom(payload.roomId)).except(userRoom(exceptUserId)).emit(event, payload)
})

const shutdown = async () => {
    console.log('\nEncerrando websocket...')
    io.close()
    await rabbit.close()
    process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

httpServer.listen(port, () => {
    console.log(`Websocket iniciado na porta ${port}. Exchange: ${exchange}`)
})
