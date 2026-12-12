/**
 * Rotas da API (o Nginx remove o prefixo /api/ antes de chegar aqui).
 *
 * Públicas: POST /login e POST /users (cadastro).
 * Todo o resto passa pelo AuthMiddleware: o token vem do cookie auth_token.
 */
import express, { Router } from 'express'
import fileUpload from 'express-fileupload'
import ParseCookiesMiddleware from '../app/Http/Middlewares/ParseCookiesMiddleware.js'
import MetricsMiddleware from '../app/Http/Middlewares/MetricsMiddleware.js'
import AuthMiddleware from '../app/Http/Middlewares/AuthMiddleware.js'
import ErrorMiddleware from '../app/Http/Middlewares/ErrorMiddleware.js'
import MetricsController from '../app/Http/Controllers/MetricsController.js'
import Return404Controller from '../app/Http/Controllers/Return404Controller.js'
import LoginController from '../app/Http/Controllers/Auth/LoginController.js'
import CreateUserController from '../app/Http/Controllers/Users/CreateUserController.js'
import ListUserController from '../app/Http/Controllers/Users/ListUserController.js'
import SearchUserController from '../app/Http/Controllers/Users/SearchUserController.js'
import meRouter from './apis/meRouter.js'
import courseRouter from './apis/courseRouter.js'

const router = Router()

/** Mede toda requisição (Prometheus). O /metrics é coletado direto no nodeweb; o Nginx responde 404 de fora */
router.use(MetricsMiddleware)
router.get('/metrics', MetricsController)

router.use(ParseCookiesMiddleware)
router.use(express.json())
router.use(express.urlencoded({ extended: true }))
router.use(fileUpload())

/** Sem token */
router.post('/login', LoginController)
router.post('/users', CreateUserController)

/** Daqui para baixo, só com cookie auth_token válido */
router.use(AuthMiddleware)

router.get('/users', ListUserController)
router.get('/search/users', SearchUserController)
router.use('/me', meRouter)
router.use('/courses', courseRouter)

router.use(Return404Controller)
router.use(ErrorMiddleware)

export default router
