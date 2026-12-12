import { Op } from 'sequelize'
import elastic from '../../database/connections/elastic.js'
import UserModel from '../Models/UserModel.js'

/**
 * A cópia dos usuários no Elasticsearch (índice "users"). O Postgres é a fonte da verdade.
 * Quem chama sync é só o SyncElasticJob, no worker; a busca é usada pelo Controller e pela Tool do MCP.
 */
const INDEX = 'users'

/** Só o que a busca precisa: a senha nunca entra no índice */
const toDocument = ({ name, email }) => ({ name, email })

const upsert = async (user) => {
    const { data } = await elastic.put(`/${INDEX}/_doc/${user.id}`, toDocument(user))

    return data.result // "created" ou "updated"
}

/** 404 não é erro: o objetivo era o documento não existir */
const remove = async (id) => {
    const { data } = await elastic.delete(`/${INDEX}/_doc/${id}`, {
        validateStatus: (status) => status === 200 || status === 404
    })

    return data.result // "deleted" ou "not_found"
}

/** fuzziness perdoa erro de digitação ("alcie"); bool_prefix acha a palavra ainda incompleta ("ali") */
const buildQuery = (term) => ({
    bool: {
        should: [
            { multi_match: { query: term, fields: ['name', 'email'], fuzziness: 'AUTO' } },
            { multi_match: { query: term, fields: ['name', 'email'], type: 'bool_prefix' } }
        ]
    }
})

export default {
    /** Espelha o estado ATUAL do Postgres: existe → grava; não existe mais → apaga */
    async sync(id) {
        const user = await UserModel.findByPk(id)

        if (!user) {
            return remove(id)
        }

        return upsert(user)
    },

    /** O Elasticsearch acha e ordena os ids; os dados vêm do Postgres (sem password, pelo defaultScope) */
    async search(term, { page, limit }) {
        const { data } = await elastic.post(`/${INDEX}/_search?ignore_unavailable=true`, {
            _source: false,
            from: (page - 1) * limit,
            size: limit,
            query: buildQuery(term)
        })

        const ids = data.hits.hits.map(({ _id }) => Number(_id))
        const users = await UserModel.findAll({ where: { id: { [Op.in]: ids } } })
        const total = data.hits.total.value

        return {
            page,
            limit,
            total,
            next: page * limit < total ? page + 1 : null,
            data: ids.map((id) => users.find((user) => user.id === id)).filter(Boolean)
        }
    }
}
