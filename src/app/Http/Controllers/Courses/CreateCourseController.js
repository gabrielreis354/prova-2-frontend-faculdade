import CourseService from '../../../Services/CourseService.js'
import { courseSchema } from '../../Schemas.js'

export default async function CreateCourseController(request, response) {
    const course = await CourseService.create(courseSchema.parse(request.body))

    return response.status(201).json(course)
}
