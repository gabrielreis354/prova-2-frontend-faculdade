import CourseService from '../../../Services/CourseService.js'
import { idSchema } from '../../Schemas.js'

export default async function GetCourseController(request, response) {
    return response.json(await CourseService.findById(idSchema.parse(request.params.id)))
}
