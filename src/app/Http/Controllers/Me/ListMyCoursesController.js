import EnrollmentService from '../../../Services/EnrollmentService.js'

export default async function ListMyCoursesController(request, response) {
    return response.json(await EnrollmentService.listMine(request.userId))
}
