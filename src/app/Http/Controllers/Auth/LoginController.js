import UserService from '../../../Services/UserService.js'
import { loginSchema } from '../../Schemas.js'

/** POST /login: devolve { token }. O frontend grava o cookie auth_token. */
export default async function LoginController(request, response) {
    const { email, password } = loginSchema.parse(request.body)
    const token = await UserService.authenticate(email, password)

    return response.json({ token })
}
