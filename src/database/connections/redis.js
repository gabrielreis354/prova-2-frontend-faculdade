import { configDotenv } from 'dotenv'
import { createClient } from 'redis'
import { sleep } from '../../utils/sleep.js'

const FIRST_CONNECT_SECONDS = 2

export default (() => {
    configDotenv({
        quiet: true
    })

    const isDocker = process.env.IS_DOCKER === 'true'
    const redisHost = process.env.REDIS_HOST || (isDocker ? 'redis_host' : 'localhost')
    const redisPort = process.env.REDIS_PORT || '6379'

    const client = createClient({
        url: `redis://${redisHost}:${redisPort}`,
        disableOfflineQueue: true   // Redis fora do ar: o comando falha na hora, em vez de prender a requisição
    })

    client.on('error', (error) => {
        console.error('Redis:', error.message)
    })

    // Conecta só no primeiro uso (importar o módulo não abre conexão). Depois disso o próprio client reconecta
    // sozinho; enquanto não estiver pronto, o comando falha rápido e quem chamou segue sem cache.
    const connect = async () => {
        if (client.isReady) {
            return
        }

        if (!client.isOpen) {
            await Promise.race([client.connect(), sleep(FIRST_CONNECT_SECONDS)])
        }

        if (!client.isReady) {
            throw new Error('Redis indisponível')
        }
    }

    const get = async (key) => {
        await connect()
        return client.get(key)
    }

    // ttlSeconds: a chave expira sozinha (o TTL do cache)
    const set = async (key, value, ttlSeconds) => {
        await connect()
        return client.set(key, value, { expiration: { type: 'EX', value: ttlSeconds } })
    }

    // Apaga todas as chaves que começam com o prefixo (SCAN não trava o Redis, ao contrário do KEYS)
    const delByPrefix = async (prefix) => {
        await connect()

        for await (const keys of client.scanIterator({ MATCH: `${prefix}:*`, COUNT: 100 })) {
            if (keys.length > 0) {
                await client.del(keys)
            }
        }
    }

    return { get, set, delByPrefix }
})()
