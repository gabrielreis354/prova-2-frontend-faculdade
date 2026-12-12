import CourseModel from '../Models/CourseModel.js'
import CourseUserModel from '../Models/CourseUserModel.js'
import HttpError from '../Errors/HttpError.js'
import CacheService from './CacheService.js'
import paginate from '../../utils/paginate.js'

const LIST_CACHE = 'courses:list'

export default {
    paginate(pagination) {
        return paginate(CourseModel, { ...pagination, order: [['id', 'ASC']] })
    },

    /** Listagem com cache-aside: { data, isHit } */
    list({ page, limit }) {
        return CacheService.remember(`${LIST_CACHE}:page=${page}:limit=${limit}`, () => this.paginate({ page, limit }))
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

    async create({ name, professor }) {
        const course = await CourseModel.create({ name, professor })
        await CacheService.forget(LIST_CACHE)

        return course
    },

    async update(id, { name, professor }) {
        const course = await this.findById(id)

        await course.update({
            ...(name && { name }),
            ...(professor && { professor })
        })
        await CacheService.forget(LIST_CACHE)

        return course
    },

    async remove(id) {
        const course = await this.findById(id)

        await course.destroy()
        await CacheService.forget(LIST_CACHE)
    },

    /** O chat usa: só entra na sala quem está matriculado (a relação N×N, nunca o que o cliente afirma) */
    async isEnrolled(userId, courseId) {
        const enrollment = await CourseUserModel.findOne({ where: { user_id: userId, course_id: courseId } })

        return Boolean(enrollment)
    }
}
