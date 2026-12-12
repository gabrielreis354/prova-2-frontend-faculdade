import MessageModel from '../Models/MessageModel.js'

const DEFAULT_LIMIT = 20

/** Mensagens do chat: a sala é um curso. Quem chama save é o SaveMessageJob, no worker */
export default {
    save({ courseId, userId, text, sentAt }) {
        return MessageModel.create({
            course_id: courseId,
            user_id: userId,
            text,
            created_at: new Date(sentAt) // a hora do envio, não a hora em que o worker gravou
        })
    },

    /** As últimas mensagens da sala, da mais antiga para a mais nova, só com o nome do autor */
    async latest(courseId, limit = DEFAULT_LIMIT) {
        const messages = await MessageModel.findAll({
            where: { course_id: courseId },
            include: [{ association: 'author', attributes: ['name'] }],
            order: [['created_at', 'DESC'], ['id', 'DESC']],
            limit
        })

        return messages.reverse().map(({ user_id: userId, author, text, created_at: sentAt }) => ({
            userId,
            userName: author.name,
            text,
            sentAt
        }))
    }
}
