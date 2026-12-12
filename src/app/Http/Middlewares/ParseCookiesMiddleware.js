import parseCookies from '../../../utils/parseCookies.js'

/** Lê o cabeçalho Cookie e monta request.cookies */
export default function ParseCookiesMiddleware(request, response, next) {
    request.cookies = parseCookies(request.headers.cookie)

    return next()
}
