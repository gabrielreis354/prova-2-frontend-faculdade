import UserService from '../../../Services/UserService.js'

/** GET /me: o usuário vem do token (request.userId), nunca da URL */
export default async function GetMeController(request, response) {
    return response.json(await UserService.findById(request.userId))
}
