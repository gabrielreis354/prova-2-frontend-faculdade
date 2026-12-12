import UserService from '../../../Services/UserService.js'
import { readPagination } from '../../../../utils/paginate.js'

/** GET /users?page=&limit= */
export default async function ListUserController(request, response) {
    return response.json(await UserService.paginate(readPagination(request.query)))
}
