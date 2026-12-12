import UserService from '../../../Services/UserService.js'
import { readPagination } from '../../../../utils/paginate.js'

/** GET /users?page=&limit= (X-Cache diz se veio do Redis) */
export default async function ListUserController(request, response) {
    const { data, isHit } = await UserService.list(readPagination(request.query))

    response.set('X-Cache', isHit ? 'HIT' : 'MISS')

    return response.json(data)
}
