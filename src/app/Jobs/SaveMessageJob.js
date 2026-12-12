import { createJob } from '../../utils/job.js'
import ChatService from '../Services/ChatService.js'

/** Fila save-message: o Event chat:message despacha e este worker grava a mensagem no Postgres */
export default createJob({
    name: 'SaveMessageJob',
    handle: async ({ courseId, userId, text, sentAt }) => {
        const { id } = await ChatService.save({ courseId, userId, text, sentAt })

        console.log(`Mensagem ${id} do usuário ${userId} salva na sala ${courseId}`)
    }
})
