import sharp from 'sharp'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/env', () => ({ env: {} }))

const {
    baseImageSatisfies,
    generatePlaceholder,
    getBaseImageSize,
    processImage,
    readImageSize,
    stripImageMetadata,
} = await import('./images')

const RED = { r: 255, g: 0, b: 0 }
const BLUE = { r: 0, g: 0, b: 255 }

/** 400 × 200 px: levá polovina červená, pravá modrá. */
const twoHalves = async () =>
    sharp({ create: { width: 400, height: 200, channels: 3, background: RED } })
        .composite([
            {
                input: await sharp({
                    create: { width: 200, height: 200, channels: 3, background: BLUE },
                })
                    .png()
                    .toBuffer(),
                left: 200,
                top: 0,
            },
        ])
        .png()
        .toBuffer()

const pixel = async (input: Buffer, x: number, y: number) => {
    const { data, info } = await sharp(input)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })
    const offset = (y * info.width + x) * 4

    return { r: data[offset], g: data[offset + 1], b: data[offset + 2], alpha: data[offset + 3] }
}

describe('processImage', () => {
    it('výřez v procentech vezme jen pravou (modrou) polovinu', async () => {
        const output = await processImage(await twoHalves(), {
            crop: { x: 50, y: 0, width: 50, height: 100 },
            format: 'png',
        })

        expect(await readImageSize(output)).toEqual({ width: 200, height: 200 })
        expect(await pixel(output, 10, 10)).toMatchObject({ r: 0, b: 255 })
    })

    it('výřez u okraje malého obrázku nespadne', async () => {
        const tiny = await sharp({
            create: { width: 10, height: 10, channels: 3, background: RED },
        })
            .png()
            .toBuffer()
        const output = await processImage(tiny, {
            crop: { x: 99, y: 99, width: 1, height: 1 },
            format: 'png',
        })

        expect(await readImageSize(output)).toEqual({ width: 1, height: 1 })
    })

    it('cover ořízne na čtverec a nikdy nezvětšuje', async () => {
        const source = await twoHalves()

        expect(
            await readImageSize(
                await processImage(source, { width: 100, height: 100, fit: 'cover' }),
            ),
        ).toEqual({ width: 100, height: 100 })
        expect(await readImageSize(await processImage(source, { width: 2000 }))).toEqual({
            width: 400,
            height: 200,
        })
    })

    it('zoom-out položí obrázek na průhledné plátno', async () => {
        const output = await processImage(await twoHalves(), {
            crop: { x: -50, y: 0, width: 200, height: 100 },
            format: 'png',
        })

        expect(await readImageSize(output)).toEqual({ width: 800, height: 200 })
        expect((await pixel(output, 10, 10)).alpha).toBe(0)
        expect(await pixel(output, 250, 10)).toMatchObject({ r: 255, alpha: 255 })
    })

    it('JPEG zploští průhlednost na bílou', async () => {
        const output = await processImage(await twoHalves(), {
            crop: { x: -50, y: 0, width: 200, height: 100 },
            format: 'jpg',
        })

        expect((await sharp(output).metadata()).format).toBe('jpeg')
        expect(await pixel(output, 10, 10)).toMatchObject({ r: 255, g: 255, b: 255 })
    })

    it('výchozí formát je WebP, AVIF funguje', async () => {
        const source = await twoHalves()

        expect((await sharp(await processImage(source, { width: 50 })).metadata()).format).toBe(
            'webp',
        )
        expect(
            (await sharp(await processImage(source, { width: 50, format: 'avif' })).metadata())
                .format,
        ).toBe('heif')
    })
})

describe('orientace a metadata', () => {
    /** JPEG 200 × 100 px, který má podle EXIF ležet na boku (otočení o 90°). */
    const rotatedJpeg = () =>
        sharp({ create: { width: 200, height: 100, channels: 3, background: RED } })
            .jpeg()
            .withMetadata({ orientation: 6 })
            .toBuffer()

    it('rozměry po otočení podle EXIF', async () => {
        expect(await readImageSize(await rotatedJpeg())).toEqual({ width: 100, height: 200 })
    })

    it('odstranění metadat otočí pixely a EXIF zahodí', async () => {
        const stripped = await stripImageMetadata(await rotatedJpeg(), 'image/jpeg')
        const metadata = await sharp(stripped).metadata()

        expect(metadata.exif).toBeUndefined()
        expect(metadata.orientation).toBeUndefined()
        expect({ width: metadata.width, height: metadata.height }).toEqual({
            width: 100,
            height: 200,
        })
    })
})

describe('pracovní kopie', () => {
    it('jen pro obrázky větší než 2560 px', () => {
        expect(getBaseImageSize({ width: 5120, height: 2560 })).toEqual({
            width: 2560,
            height: 1280,
        })
        expect(getBaseImageSize({ width: 2000, height: 1000 })).toBeNull()
        expect(getBaseImageSize({ width: null, height: null })).toBeNull()
    })

    it('stačí, jen když má kopie dost pixelů i po výřezu', () => {
        const base = { width: 2560, height: 1280 }

        expect(baseImageSatisfies({ width: 800 }, base)).toBe(true)
        expect(
            baseImageSatisfies({ width: 2000, crop: { x: 0, y: 0, width: 50, height: 50 } }, base),
        ).toBe(false)
        expect(baseImageSatisfies({ format: 'png' }, base)).toBe(false)
    })
})

describe('generatePlaceholder', () => {
    it('má rozměr varianty, nejvýš strop', async () => {
        expect(await readImageSize(await generatePlaceholder({ width: 160, height: 90 }))).toEqual({
            width: 160,
            height: 90,
        })
        expect(await readImageSize(await generatePlaceholder(null))).toEqual({
            width: 400,
            height: 300,
        })
    })
})
