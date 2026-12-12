import CourseService from '../../../Services/CourseService.js'
import { idSchema, updateCourseSchema } from '../../Schemas.js'

export default async function UpdateCourseController(request, response) {
    const id = idSchema.parse(request.params.id)

    return response.json(await CourseService.update(id, updateCourseSchema.parse(request.body)))
}
