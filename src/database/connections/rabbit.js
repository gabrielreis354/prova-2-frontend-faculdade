import { configDotenv } from 'dotenv';
import { connect as amqpConnect } from 'amqplib';
import { sleep } from '../../utils/sleep.js';

export default (() => {
    configDotenv({
        quiet: true
    });

    // Uma conexão e um canal por processo. Guardam a PROMESSA: duas chamadas simultâneas esperam a mesma
    let connection = null;
    let channel = null;
    let isClosing = false;
    let isResuming = false;

    // Quem consome (worker e websocket) volta a consumir sozinho se o RabbitMQ reiniciar
    const consumers = [];

    const isDocker = process.env.IS_DOCKER === 'true';
    const rabbitHost = process.env.RABBITMQ_HOST || (isDocker ? 'rabbitmq_host' : 'localhost');
    const rabbitPort = process.env.RABBITMQ_PORT || '5672';
    const rabbitUser = process.env.RABBITMQ_USER;
    const rabbitPassword = process.env.RABBITMQ_PASSWORD;

    const maxAttempts = 40; // 40 x 3 s: cobre a primeira subida lenta do RabbitMQ
    const retryDelaySeconds = 3; // sleep() recebe SEGUNDOS

    const rabbitUrl = process.env.RABBITMQ_URL || null;
    const rabbitOptions = {
        protocol: 'amqp',
        hostname: rabbitHost,
        port: Number(rabbitPort),
        username: rabbitUser,
        password: rabbitPassword
    };

    const resumeConsumers = async () => {
        if (isResuming) {
            return;
        }

        isResuming = true;

        while (isResuming) {
            try {
                for (const start of consumers) {
                    await start();
                }

                isResuming = false;
                console.log('RabbitMQ: consumo retomado');
            } catch (error) {
                console.error('RabbitMQ: falha ao retomar o consumo:', error.message);
                await sleep(retryDelaySeconds);
            }
        }
    };

    const handleClose = () => {
        connection = null;
        channel = null;

        if (isClosing) {
            return;
        }

        console.warn('RabbitMQ: conexão perdida');

        if (consumers.length > 0) {
            resumeConsumers();
        }
    };

    const open = async () => {
        for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
            try {
                const opened = await amqpConnect(rabbitUrl || rabbitOptions);

                // Sem um listener de "error", a queda do RabbitMQ derrubaria o processo inteiro
                opened.on('error', (error) => console.error('RabbitMQ:', error.message));
                opened.on('close', handleClose);

                return opened;
            } catch (error) {
                if (attempt === maxAttempts) {
                    // Só host e porta: a URL/opções carregam usuário e senha e não podem ir para o log
                    console.error(`RabbitMQ falhou após ${maxAttempts} tentativas. Host=${rabbitHost}:${rabbitPort}`);
                    throw error;
                }

                console.warn(`RabbitMQ conexão falhou (tentativa ${attempt}/${maxAttempts}), retry em ${retryDelaySeconds}s...`);
                await sleep(retryDelaySeconds);
            }
        }
    };

    const connect = () => {
        connection = connection ?? open().catch((error) => {
            connection = null;
            throw error;
        });

        return connection;
    };

    const openChannel = async () => {
        const opened = await (await connect()).createChannel();

        opened.on('error', (error) => console.error('RabbitMQ (canal):', error.message));
        opened.on('close', () => { channel = null; });

        return opened;
    };

    const createChannel = () => {
        channel = channel ?? openChannel().catch((error) => {
            channel = null;
            throw error;
        });

        return channel;
    };

    // Exchange explícito (o nome vem por parâmetro): fanout copia a mensagem para TODAS as filas ligadas
    const assertExchange = async (exchange, type = 'fanout', options = { durable: false }) => {
        const ch = await createChannel();
        await ch.assertExchange(exchange, type, options);
        return ch;
    };

    // Producer: publica no exchange; quem entrega é o fanout
    const notify = async (exchange, event, payload) => {
        const ch = await assertExchange(exchange);
        const message = Buffer.from(JSON.stringify({ event, payload }));

        return ch.publish(exchange, '', message);
    };

    // Consumer: cria uma fila DINÂMICA só deste processo (nome vazio, exclusive) e a liga ao exchange
    const startSubscription = async (exchange, onNotification) => {
        const ch = await assertExchange(exchange);
        const { queue } = await ch.assertQueue('', { exclusive: true });

        await ch.bindQueue(queue, exchange, '');

        return ch.consume(queue, (msg) => {
            if (!msg) {
                return;
            }

            const { event, payload } = JSON.parse(msg.content.toString());

            onNotification(event, payload);
        }, { noAck: true });
    };

    const subscribe = (exchange, onNotification) => {
        const start = () => startSubscription(exchange, onNotification);
        consumers.push(start);

        return start();
    };

    const assertQueue = async (queue, options = { durable: true }) => {
        const ch = await createChannel();
        await ch.assertQueue(queue, options);
        return ch;
    };

    const publish = async (queue, message, options = {}) => {
        const ch = await assertQueue(queue);
        const buffer = Buffer.from(typeof message === 'string' ? message : JSON.stringify(message));
        return ch.sendToQueue(queue, buffer, options);
    };

    const startConsumer = async (queue, onMessage, options) => {
        const ch = await assertQueue(queue);

        // Um Job por vez, na ordem da fila: dois Jobs do mesmo registro nunca correm em paralelo
        await ch.prefetch(1);

        return ch.consume(queue, async (msg) => {
            if (!msg) {
                return;
            }

            await onMessage(msg, ch);

            if (options.noAck) {
                return;
            }

            try {
                ch.ack(msg);
            } catch (error) {
                // O canal caiu durante o Job: o RabbitMQ entrega a mensagem de novo
                console.error('RabbitMQ: ack não enviado:', error.message);
            }
        }, options);
    };

    const consume = (queue, onMessage, options = { noAck: false }) => {
        const start = () => startConsumer(queue, onMessage, options);
        consumers.push(start);

        return start();
    };

    const close = async () => {
        isClosing = true;

        if (channel) {
            await (await channel).close();
        }

        if (connection) {
            await (await connection).close();
        }

        isClosing = false;
    };

    return {
        connect,
        createChannel,
        assertQueue,
        assertExchange,
        notify,
        subscribe,
        publish,
        consume,
        close
    };
})();
