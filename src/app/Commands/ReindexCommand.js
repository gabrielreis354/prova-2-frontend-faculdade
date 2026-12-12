import rabbit from '../../database/connections/rabbit.js'
import sequelize from '../../database/connections/sequelize.js'
import UserService from '../Services/UserService.js'

export default {
    name: 'reindex',
    description: 'Despacha um SyncElasticJob por usuário (quem indexa no Elasticsearch é o worker)',

    async handle() {
        const total = await UserService.reindex()

        console.log(`${total} SyncElasticJob despachados na fila sync-elastic`)

        await rabbit.close()
        await sequelize.close()
    }
}
