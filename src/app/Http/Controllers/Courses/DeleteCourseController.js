import CourseService from '../../../Services/CourseService.js'
import { idSchema } from '../../Schemas.js'

export default async function DeleteCourseController(request, response) {
    await CourseService.remove(idSchema.parse(request.params.id))

    return response.status(204).end()
}
