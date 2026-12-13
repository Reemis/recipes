import sharp from 'sharp'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/env', () => ({ env: {} }))

const { detectMimeType, toBasename, validateFilename, validateTransforms, withMimeExtension } =
    await import('./validators')

describe('název souboru', () => {
    it('z cesty jen poslední segment, normalizovaný', () => {
        expect(toBasename('C:\\Users\\jana\\Fotky\\dovolená.jpg')).toBe('dovolená.jpg')
        expect(toBasename('../../etc/passwd')).toBe('passwd')
        expect(toBasename('cafe\u0301.png')).toBe('café.png')
    })

    it('odmítne prázdný, tečky, lomítka, řídicí znaky a příliš dlouhý', () => {
        expect(validateFilename('foto.jpg').valid).toBe(true)

        for (const name of [
            '',
            '.',
            '..',
            'a/b.jpg',
            'a\\b.jpg',
            'a\u0000.jpg',
            `${'ž'.repeat(101)}.jpg`,
        ]) {
            expect(validateFilename(name).valid).toBe(false)
        }
    })

    it('přípona podle skutečného typu', () => {
        expect(withMimeExtension('foto.png', 'image/jpeg')).toBe('foto.jpg')
        expect(withMimeExtension('foto.jpeg', 'image/jpeg')).toBe('foto.jpeg')
        expect(withMimeExtension('foto', 'image/webp')).toBe('foto.webp')
    })
})

describe('typ podle obsahu', () => {
    it('pozná obrázek bez ohledu na příponu a odmítne nepovolený typ', async () => {
        const png = await sharp({
            create: { width: 2, height: 2, channels: 3, background: '#000' },
        })
            .png()
            .toBuffer()

        expect(await detectMimeType(png, ['image/png'])).toEqual({
            valid: true,
            mimeType: 'image/png',
        })
        expect((await detectMimeType(png, ['image/jpeg'])).valid).toBe(false)
        expect((await detectMimeType(Buffer.from('<html>hello</html>'), ['image/png'])).valid).toBe(
            false,
        )
    })
})

describe('validateTransforms', () => {
    it('strop rozměru', () => {
        expect(validateTransforms({ width: 4096 }).valid).toBe(true)
        expect(validateTransforms({ width: 4097 }).valid).toBe(false)
        expect(validateTransforms({ height: 5000 }).valid).toBe(false)
    })

    it('výřez musí mít rozměr a překrývat obrázek', () => {
        expect(validateTransforms({ crop: { x: -50, y: 0, width: 200, height: 100 } }).valid).toBe(
            true,
        )
        expect(validateTransforms({ crop: { x: 0, y: 0, width: 0, height: 50 } }).valid).toBe(false)
        expect(validateTransforms({ crop: { x: 0, y: 0, width: 401, height: 50 } }).valid).toBe(
            false,
        )
        expect(validateTransforms({ crop: { x: 100, y: 0, width: 10, height: 10 } }).valid).toBe(
            false,
        )
        expect(validateTransforms({ crop: { x: -20, y: 0, width: 20, height: 10 } }).valid).toBe(
            false,
        )
    })
})
