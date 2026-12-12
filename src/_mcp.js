import { Command } from 'commander'
import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import app from './bootstrap/app.js'
import loadTools from './utils/loadTools.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

/** Inicializador (variáveis de ambiente e relações dos Models) */
app()

const program = new Command()

program
    .name('mcp')
    .description('Servidor MCP: expõe as Tools da aplicação para uma IA (agente) usar')
    .option('--transport <transport>', 'Como a IA conecta: "http" (rede) ou "stdio" (processo local)')
    .option('--port <port>', 'Porta do servidor MCP (só no transporte http)')
    .parse(process.argv)

const options = program.opts()
const transport = options.transport || 'http'
const port = Number(options.port || 3003)

const tools = await loadTools(path.join(__dirname, 'app', 'Tools'))

if (tools.length === 0) {
    console.warn('Atenção: nenhuma Tool registrada em app/Tools')
}

// stdio usa a saída padrão para o protocolo: log só no stderr
const log = (...args) => console.error(...args)

// Para a IA só vai a mensagem dos erros previstos (ex.: "Curso não encontrado"); os outros ficam no log
const errorMessage = (error) => (error.name === 'HttpError') ? error.message : 'erro interno'

// Monta o servidor MCP e registra cada Tool: o entrypoint só repassa name, description e input
const createServer = () => {
    const server = new McpServer({ name: 'faculdade', version: '1.0.0' })

    for (const tool of tools) {
        server.registerTool(
            tool.name,
            { description: tool.description, inputSchema: tool.input },
            async (args) => {
                try {
                    const result = await tool.handle(args)
                    return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] }
                } catch (error) {
                    log(`Erro na Tool ${tool.name}:`, error)
                    return { isError: true, content: [{ type: 'text', text: `Erro ao executar ${tool.name}: ${errorMessage(error)}` }] }
                }
            }
        )
    }

    return server
}

const startStdio = async () => {
    await createServer().connect(new StdioServerTransport())
    log(`MCP (stdio) pronto com ${tools.length} tools`)
}

// O servidor não tem login e só atende este computador. Um site aberto no navegador poderia apontar o próprio
// domínio para 127.0.0.1 (DNS rebinding): conferir o Host recusa esse caso
const LOCAL_HOSTS = ['localhost', '127.0.0.1']

const onlyLocalHost = (request, response, next) => {
    if (LOCAL_HOSTS.includes(request.hostname)) {
        return next()
    }

    return response.status(403).json({ jsonrpc: '2.0', error: { code: -32000, message: 'Host não permitido' }, id: null })
}

const startHttp = () => {
    const web = express()
    web.disable('x-powered-by')
    web.use(onlyLocalHost)
    web.use(express.json())

    // Um endpoint só: a IA faz POST /mcp com cada chamada (JSON-RPC). Sem sessão: cada chamada é independente
    web.post('/mcp', async (request, response) => {
        const server = createServer()
        const httpTransport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined })

        response.on('close', () => {
            httpTransport.close()
            server.close()
        })

        await server.connect(httpTransport)
        await httpTransport.handleRequest(request, response, request.body)
    })

    // Sem sessão não há stream aberto pelo servidor: GET e DELETE não se aplicam
    web.all('/mcp', (request, response) => {
        response.status(405).json({ jsonrpc: '2.0', error: { code: -32000, message: 'Método não permitido' }, id: null })
    })

    web.listen(port, () => log(`MCP (http) pronto com ${tools.length} tools em http://0.0.0.0:${port}/mcp`))
}

const transports = { stdio: startStdio, http: startHttp }

if (!transports[transport]) {
    throw new Error(`Transporte desconhecido: ${transport}. Use http ou stdio.`)
}

await transports[transport]()
