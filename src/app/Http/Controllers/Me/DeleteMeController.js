import PictureService from '../../../Services/PictureService.js'
import UserService from '../../../Services/UserService.js'

/** DELETE /me: exclui a própria conta. O usuário vem do token, nunca da URL */
export default async function DeleteMeController(request, response) {
    await PictureService.removeFile(request.userId)
    await UserService.remove(request.userId)

    return response.status(204).end()
}
