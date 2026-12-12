import EnrollmentService from '../../../Services/EnrollmentService.js'
import { idSchema } from '../../Schemas.js'

export default async function UnenrollController(request, response) {
    await EnrollmentService.unenroll(request.userId, idSchema.parse(request.params.id))

    return response.status(204).end()
}
