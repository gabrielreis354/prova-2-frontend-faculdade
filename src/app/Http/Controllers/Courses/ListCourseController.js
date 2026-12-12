import CourseService from '../../../Services/CourseService.js'
import { readPagination } from '../../../../utils/paginate.js'

/** GET /courses?page=&limit= (X-Cache diz se veio do Redis) */
export default async function ListCourseController(request, response) {
    const { data, isHit } = await CourseService.list(readPagination(request.query))

    response.set('X-Cache', isHit ? 'HIT' : 'MISS')

    return response.json(data)
}
