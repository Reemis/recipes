import { describe, expect, it } from 'vitest'

import { generateToken, hashToken } from './token'

describe('token pozvánky', () => {
    it('má 256 bitů a je pokaždé jiný', () => {
        const first = generateToken()

        expect(first).toMatch(/^[0-9a-f]{64}$/)
        expect(generateToken()).not.toBe(first)
    })

    it('hash je SHA-256, stálý a liší se od tokenu', () => {
        const token = generateToken()

        expect(hashToken(token)).toMatch(/^[0-9a-f]{64}$/)
        expect(hashToken(token)).toBe(hashToken(token))
        expect(hashToken(token)).not.toBe(token)
    })
})
