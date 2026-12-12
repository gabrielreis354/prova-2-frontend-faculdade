import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import UserModel from '../Models/UserModel.js'
import SyncElasticJob from '../Jobs/SyncElasticJob.js'
import HttpError from '../Errors/HttpError.js'
import paginate from '../../utils/paginate.js'

const SALT_ROUNDS = 10
const SYNC_QUEUE = 'sync-elastic'
const WITH_RELATIONS = [
    'addresses',
    { association: 'courses', through: { attributes: [] } }
]

const syncElastic = (id) => SyncElasticJob.dispatch(SYNC_QUEUE, { id })

const ensureEmailIsFree = async (email, exceptId) => {
    const found = await UserModel.findOne({ where: { email } })
    const isTaken = found && found.id !== exceptId

    if (isTaken) {
        throw new HttpError(409, 'E-mail já cadastrado')
    }
}

/** Regra de negócio do usuário. Controller, Job e Tool só chamam daqui. */
export default {
    async create({ name, email, password }) {
        await ensureEmailIsFree(email)

        const hash = await bcrypt.hash(password, SALT_ROUNDS)
        const { id } = await UserModel.create({ name, email, password: hash })

        // O índice do Elasticsearch só é escrito pelo worker: aqui apenas se despacha o Job
        await syncElastic(id)

        return UserModel.findByPk(id)
    },

    /** Confere e-mail e senha e devolve o JWT (mesma mensagem nos dois erros: não revela qual falhou) */
    async authenticate(email, password) {
        const user = await UserModel.scope('withPassword').findOne({ where: { email } })
        const isPasswordValid = user && await bcrypt.compare(password, user.password)

        if (!isPasswordValid) {
            throw new HttpError(401, 'E-mail ou senha inválidos')
        }

        return jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
            expiresIn: process.env.JWT_EXPIRES_IN || '1d'
        })
    },

    async findById(id) {
        const user = await UserModel.findByPk(id, { include: WITH_RELATIONS })

        if (!user) {
            throw new HttpError(404, 'Usuário não encontrado')
        }

        return user
    },

    /** Só name, email e password mudam: qualquer outro campo do corpo (id, picture...) é ignorado */
    async update(id, { name, email, password }) {
        const user = await this.findById(id)

        if (email) {
            await ensureEmailIsFree(email, id)
        }

        const changes = {
            ...(name && { name }),
            ...(email && { email }),
            ...(password && { password: await bcrypt.hash(password, SALT_ROUNDS) })
        }

        await user.update(changes)
        await syncElastic(id)

        return this.findById(id)
    },

    async setPicture(id, fileName) {
        const user = await this.findById(id)

        await user.update({ picture: fileName })

        return this.findById(id)
    },

    paginate(pagination) {
        return paginate(UserModel, { ...pagination, order: [['id', 'ASC']] })
    }
}
