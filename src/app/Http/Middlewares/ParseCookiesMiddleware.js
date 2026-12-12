/** Lê o cabeçalho Cookie e monta request.cookies (o valor pode conter "=", como em tokens) */
export default function ParseCookiesMiddleware(request, response, next) {
    const cookieHeader = request.headers.cookie
    request.cookies = {}

    if (!cookieHeader) {
        return next()
    }

    for (const pair of cookieHeader.split(';')) {
        const separator = pair.indexOf('=')

        if (separator < 0) {
            continue
        }

        const name = pair.slice(0, separator).trim()
        request.cookies[name] = decodeURIComponent(pair.slice(separator + 1).trim())
    }

    return next()
}
