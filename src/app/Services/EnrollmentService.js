import { Op } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'
import CourseModel from '../Models/CourseModel.js'
import CourseUserModel from '../Models/CourseUserModel.js'
import HttpError from '../Errors/HttpError.js'

/** Matrícula: a relação N×N usuário ↔ curso, sempre do usuário do token */
const listMine = (userId) => CourseModel.findAll({
    include: [{
        association: 'students',
        where: { id: userId },
        attributes: [],
        through: { attributes: [] }
    }],
    order: [['id', 'ASC']]
})

export default {
    listMine,

    /** Substitui as matrículas pelo array enviado (cursos inexistentes recusam tudo, sem matrícula parcial) */
    async enroll(userId, courseIds) {
        const uniqueIds = [...new Set(courseIds)]
        const existing = await CourseModel.count({ where: { id: { [Op.in]: uniqueIds } } })

        if (existing !== uniqueIds.length) {
            throw new HttpError(400, 'Algum curso informado não existe')
        }

        await sequelize.transaction(async (transaction) => {
            await CourseUserModel.destroy({ where: { user_id: userId }, transaction })
            await CourseUserModel.bulkCreate(
                uniqueIds.map((courseId) => ({ user_id: userId, course_id: courseId })),
                { transaction }
            )
        })

        return listMine(userId)
    },

    async unenroll(userId, courseId) {
        const removed = await CourseUserModel.destroy({ where: { user_id: userId, course_id: courseId } })

        if (!removed) {
            throw new HttpError(404, 'Matrícula não encontrada')
        }
    }
}
