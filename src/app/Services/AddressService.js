import AddressModel from '../Models/AddressModel.js'
import HttpError from '../Errors/HttpError.js'

/** Endereços do próprio usuário: TODA consulta filtra pelo dono (user_id vem do token, nunca do cliente) */
const findOwned = async (userId, id) => {
    const address = await AddressModel.findOne({ where: { id, user_id: userId } })

    if (!address) {
        throw new HttpError(404, 'Endereço não encontrado')
    }

    return address
}

export default {
    listMine(userId) {
        return AddressModel.findAll({ where: { user_id: userId }, order: [['id', 'ASC']] })
    },

    create(userId, { name, district, city }) {
        return AddressModel.create({ user_id: userId, name, district, city })
    },

    async update(userId, id, { name, district, city }) {
        const address = await findOwned(userId, id)

        return address.update({
            ...(name && { name }),
            ...(district && { district }),
            ...(city && { city })
        })
    },

    async remove(userId, id) {
        const address = await findOwned(userId, id)

        await address.destroy()
    }
}
