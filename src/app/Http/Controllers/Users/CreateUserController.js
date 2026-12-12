import UserService from '../../../Services/UserService.js'
import { createUserSchema } from '../../Schemas.js'

/** POST /users (público): cadastro com senha em bcrypt */
export default async function CreateUserController(request, response) {
    const user = await UserService.create(createUserSchema.parse(request.body))

    return response.status(201).json(user)
}
