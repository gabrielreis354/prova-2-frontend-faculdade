import UserService from '../../../Services/UserService.js'
import { updateUserSchema } from '../../Schemas.js'

/** PUT /me: id, picture e qualquer outro campo do corpo são descartados pelo schema */
export default async function UpdateMeController(request, response) {
    const user = await UserService.update(request.userId, updateUserSchema.parse(request.body))

    return response.json(user)
}
