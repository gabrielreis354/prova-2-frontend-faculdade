import { Router } from 'express'
import GetMeController from '../../app/Http/Controllers/Me/GetMeController.js'
import UpdateMeController from '../../app/Http/Controllers/Me/UpdateMeController.js'
import DeleteMeController from '../../app/Http/Controllers/Me/DeleteMeController.js'
import UploadPictureController from '../../app/Http/Controllers/Me/UploadPictureController.js'
import GetPictureController from '../../app/Http/Controllers/Me/GetPictureController.js'
import ListMyAddressesController from '../../app/Http/Controllers/Me/ListMyAddressesController.js'
import CreateMyAddressController from '../../app/Http/Controllers/Me/CreateMyAddressController.js'
import UpdateMyAddressController from '../../app/Http/Controllers/Me/UpdateMyAddressController.js'
import DeleteMyAddressController from '../../app/Http/Controllers/Me/DeleteMyAddressController.js'
import ListMyCoursesController from '../../app/Http/Controllers/Me/ListMyCoursesController.js'
import EnrollController from '../../app/Http/Controllers/Me/EnrollController.js'
import UnenrollController from '../../app/Http/Controllers/Me/UnenrollController.js'
import VerifyImageMiddleware from '../../app/Http/Middlewares/VerifyImageMiddleware.js'

/** API Contextual: nenhuma rota recebe id de usuário, o dono vem sempre do token (request.userId) */
export default (() => {
    const router = Router()

    router.get('/', GetMeController)
    router.put('/', UpdateMeController)
    router.delete('/', DeleteMeController)

    router.post('/picture', VerifyImageMiddleware, UploadPictureController)
    router.get('/picture', GetPictureController)

    router.get('/addresses', ListMyAddressesController)
    router.post('/addresses', CreateMyAddressController)
    router.put('/addresses/:id', UpdateMyAddressController)
    router.delete('/addresses/:id', DeleteMyAddressController)

    router.get('/courses', ListMyCoursesController)
    router.post('/courses', EnrollController)
    router.delete('/courses/:id', UnenrollController)

    return router
})()
