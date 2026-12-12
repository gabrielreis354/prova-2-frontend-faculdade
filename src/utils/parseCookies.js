// Valor com % malformado não pode virar erro 500: fica como veio (e o token será recusado)
const decode = (value) => {
    try {
        return decodeURIComponent(value)
    } catch {
        return value
    }
}

/** Cabeçalho Cookie → objeto. Usado pela API (middleware) e pelo websocket (handshake) */
export default function parseCookies(cookieHeader = '') {
    const cookies = {}

    for (const pair of cookieHeader.split(';')) {
        const separator = pair.indexOf('=') // o valor pode conter "=", como em tokens

        if (separator < 0) {
            continue
        }

        cookies[pair.slice(0, separator).trim()] = decode(pair.slice(separator + 1).trim())
    }

    return cookies
}
