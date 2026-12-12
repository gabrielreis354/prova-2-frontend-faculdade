import CourseService from '../../../Services/CourseService.js'
import { readPagination } from '../../../../utils/paginate.js'

/** GET /courses?page=&limit= */
export default async function ListCourseController(request, response) {
    return response.json(await CourseService.paginate(readPagination(request.query)))
}
