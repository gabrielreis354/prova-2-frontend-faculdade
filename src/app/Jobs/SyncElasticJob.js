import { createJob } from '../../utils/job.js'
import UserElasticService from '../Services/UserElasticService.js'

/**
 * Disparado pelo UserService (create, update, remove e reindex).
 * Recebe só o id: o service busca o estado atual no Postgres e espelha no Elastic.
 */
export default createJob({
    name: 'SyncElasticJob',
    handle: async (payload) => {
        const { id } = payload

        const result = await UserElasticService.sync(id)

        console.log(`Usuário ${id} sincronizado no Elasticsearch: ${result}`)
    }
})
