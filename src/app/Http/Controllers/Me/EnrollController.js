import EnrollmentService from '../../../Services/EnrollmentService.js'
import { enrollSchema } from '../../Schemas.js'

/** POST /me/courses { courseIds }: substitui as matrículas do usuário do token */
export default async function EnrollController(request, response) {
    const { courseIds } = enrollSchema.parse(request.body)

    return response.json(await EnrollmentService.enroll(request.userId, courseIds))
}
