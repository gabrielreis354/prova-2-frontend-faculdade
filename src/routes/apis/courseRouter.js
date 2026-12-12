import { Router } from 'express'
import ListCourseController from '../../app/Http/Controllers/Courses/ListCourseController.js'
import GetCourseController from '../../app/Http/Controllers/Courses/GetCourseController.js'
import CreateCourseController from '../../app/Http/Controllers/Courses/CreateCourseController.js'
import UpdateCourseController from '../../app/Http/Controllers/Courses/UpdateCourseController.js'
import DeleteCourseController from '../../app/Http/Controllers/Courses/DeleteCourseController.js'

export default (() => {
    const router = Router()

    router.get('/', ListCourseController)
    router.get('/:id', GetCourseController)
    router.post('/', CreateCourseController)
    router.put('/:id', UpdateCourseController)
    router.delete('/:id', DeleteCourseController)

    return router
})()
