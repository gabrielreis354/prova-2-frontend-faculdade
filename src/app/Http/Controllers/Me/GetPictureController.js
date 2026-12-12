import PictureService from '../../../Services/PictureService.js'

/** GET /me/picture: devolve o arquivo da imagem do usuário do token */
export default async function GetPictureController(request, response) {
    return response.sendFile(await PictureService.pathOf(request.userId))
}
