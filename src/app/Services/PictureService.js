import fs from 'node:fs/promises'
import path from 'node:path'
import UserService from './UserService.js'
import HttpError from '../Errors/HttpError.js'

const STORAGE = path.resolve(process.cwd(), 'storage', 'users')

/** A foto do usuário fica em disco (volume storage-volume); o banco guarda só o nome do arquivo */
export default {
    async save(userId, file) {
        const user = await UserService.findById(userId)
        const fileName = `${userId}_${Date.now()}${path.extname(file.name).toLowerCase()}`

        await fs.mkdir(STORAGE, { recursive: true })
        await file.mv(path.join(STORAGE, fileName))

        if (user.picture) {
            await fs.rm(path.join(STORAGE, path.basename(user.picture)), { force: true })
        }

        return UserService.setPicture(userId, fileName)
    },

    /** Apaga o arquivo da foto (quem limpa o campo no banco, ou o usuário inteiro, é o UserService) */
    async removeFile(userId) {
        const { picture } = await UserService.findById(userId)

        if (!picture) {
            return
        }

        await fs.rm(path.join(STORAGE, path.basename(picture)), { force: true })
    },

    async pathOf(userId) {
        const { picture } = await UserService.findById(userId)

        if (!picture) {
            throw new HttpError(404, 'Usuário sem foto')
        }

        return path.join(STORAGE, path.basename(picture))
    }
}
