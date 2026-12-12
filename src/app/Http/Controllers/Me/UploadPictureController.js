import PictureService from '../../../Services/PictureService.js'

/** POST /me/picture (multipart, campo "picture"): VerifyImageMiddleware já validou o arquivo */
export default async function UploadPictureController(request, response) {
    return response.json(await PictureService.save(request.userId, request.files.picture))
}
