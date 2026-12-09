const BASE = 'https://redirect.invalid'

/**
 * Vrátí cestu jen tehdy, když vede na vlastní web (ochrana proti open redirectu).
 * Odmítá absolutní URL, `//host`, `/\host`, řídicí znaky a `/../..//host`.
 */
export const sanitizeRedirect = (value: string | null | undefined) => {
    if (!value || !value.startsWith('/') || value.startsWith('//')) {
        return null
    }

    if (/[\u0000-\u001F\u007F\\]/.test(value)) {
        return null
    }

    try {
        const url = new URL(value, BASE)

        if (url.origin !== BASE || url.pathname.startsWith('//')) {
            return null
        }

        return url.pathname + url.search + url.hash
    } catch {
        return null
    }
}
