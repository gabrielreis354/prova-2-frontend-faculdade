import CourseModel from '../Models/CourseModel.js'
import CourseUserModel from '../Models/CourseUserModel.js'
import HttpError from '../Errors/HttpError.js'
import paginate from '../../utils/paginate.js'

export default {
    paginate(pagination) {
        return paginate(CourseModel, { ...pagination, order: [['id', 'ASC']] })
    },

    listAll() {
        return CourseModel.findAll({ order: [['id', 'ASC']] })
    },

    async findById(id) {
        const course = await CourseModel.findByPk(id)

        if (!course) {
            throw new HttpError(404, 'Curso não encontrado')
        }

        return course
    },

    create({ name, professor }) {
        return CourseModel.create({ name, professor })
    },

    async update(id, { name, professor }) {
        const course = await this.findById(id)

        return course.update({
            ...(name && { name }),
            ...(professor && { professor })
        })
    },

    async remove(id) {
        const course = await this.findById(id)

        await course.destroy()
    },

    /** O chat usa: só entra na sala quem está matriculado (a relação N×N, nunca o que o cliente afirma) */
    async isEnrolled(userId, courseId) {
        const enrollment = await CourseUserModel.findOne({ where: { user_id: userId, course_id: courseId } })

        return Boolean(enrollment)
    }
}
