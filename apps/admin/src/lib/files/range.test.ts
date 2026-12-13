import { describe, expect, it } from 'vitest'

import { parseRange } from './range'

describe('parseRange', () => {
    it('rozsah, otevřený konec a posledních N bajtů', () => {
        expect(parseRange('bytes=0-99', 1000)).toEqual({ start: 0, end: 99 })
        expect(parseRange('bytes=900-', 1000)).toEqual({ start: 900, end: 999 })
        expect(parseRange('bytes=-100', 1000)).toEqual({ start: 900, end: 999 })
        expect(parseRange('bytes=990-2000', 1000)).toEqual({ start: 990, end: 999 })
    })

    it('mimo soubor je 416, nepodporovaný tvar celý soubor', () => {
        expect(parseRange('bytes=1000-', 1000)).toBe('unsatisfiable')
        expect(parseRange('bytes=-0', 1000)).toBe('unsatisfiable')
        expect(parseRange(null, 1000)).toBeNull()
        expect(parseRange('bytes=0-10,20-30', 1000)).toBeNull()
        expect(parseRange('bytes=50-10', 1000)).toBeNull()
    })
})
