import UserElasticService from '../../../Services/UserElasticService.js'
import { readPagination } from '../../../../utils/paginate.js'
import { searchSchema } from '../../Schemas.js'

/** GET /search/users?q=&page=&limit= (Elasticsearch) */
export default async function SearchUserController(request, response) {
    const { q } = searchSchema.parse(request.query)

    return response.json(await UserElasticService.search(q, readPagination(request.query)))
}
