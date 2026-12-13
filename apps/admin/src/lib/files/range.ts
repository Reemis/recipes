import type { ByteRange } from './storage'

/**
 * Rozsah z hlavičky `Range` pro soubor o velikosti `size`. `null` = poslat celý soubor
 * (chybějící nebo nepodporovaný tvar, víc rozsahů smí server ignorovat), `'unsatisfiable'` = 416.
 */
export const parseRange = (
    header: string | null,
    size: number,
): ByteRange | 'unsatisfiable' | null => {
    const match = header ? /^bytes=(\d*)-(\d*)$/.exec(header.trim()) : null

    if (!match || (match[1] === '' && match[2] === '')) {
        return null
    }

    const [, startRaw, endRaw] = match

    // Posledních N bajtů.
    if (startRaw === '') {
        const suffix = Number(endRaw)

        return suffix === 0 || size === 0
            ? 'unsatisfiable'
            : { start: Math.max(0, size - suffix), end: size - 1 }
    }

    const start = Number(startRaw)

    if (start >= size) {
        return 'unsatisfiable'
    }

    const end = endRaw === '' ? size - 1 : Math.min(Number(endRaw), size - 1)

    return end < start ? null : { start, end }
}
