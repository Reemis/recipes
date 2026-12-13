import 'server-only'

import sharp, { type FitEnum, type Sharp } from 'sharp'

import {
    DEFAULT_TRANSFORMS,
    type CropArea,
    type ImageFit,
    type ImageFormat,
    type ImageTransforms,
} from '@repo/files'

import { filesConfig, TRANSFORMABLE_MIME_TYPES } from './config'

const { limits, baseImage } = filesConfig

const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 }

const FITS: Record<ImageFit, keyof FitEnum> = {
    cover: 'cover',
    contain: 'contain',
    inside: 'inside',
    exact: 'fill',
}

/**
 * Sharp se stropem dekódovaných pixelů (výchozí je kolem 268 Mpx, přes 1 GB paměti na požadavek).
 * `rotate()` bez úhlu otočí podle EXIF: výstup metadata nemá a fotka z mobilu by ležela na boku.
 */
const load = (input: Buffer) => sharp(input, { limitInputPixels: limits.maxInputPixels }).rotate()

export type ImageSize = { width: number; height: number }

/** Rozměry po otočení podle EXIF. Čte se jen hlavička, bez stropu pixelů (ten hlídá upload). */
export const readImageSize = async (input: Buffer): Promise<ImageSize | null> => {
    const metadata = await sharp(input, { limitInputPixels: false }).metadata()
    const width = metadata.autoOrient.width
    const height = metadata.autoOrient.height

    return width && height ? { width, height } : null
}

/**
 * Výřez v procentech. Přesah mimo obrázek (zoom-out) je průhledné plátno, na kterém obrázek leží
 * posunutý. Plátno se drží pod `maxImageDimension`, velký zdroj se proto napřed zmenší.
 */
const applyCrop = async (input: Buffer, crop: CropArea): Promise<Sharp> => {
    const size = await readImageSize(input)

    if (!size) {
        return load(input)
    }

    const zoomedOut =
        crop.x < 0 || crop.y < 0 || crop.x + crop.width > 100 || crop.y + crop.height > 100

    if (!zoomedOut) {
        const left = Math.round((size.width * crop.x) / 100)
        const top = Math.round((size.height * crop.y) / 100)

        return load(input).extract({
            left,
            top,
            width: Math.max(
                1,
                Math.min(Math.round((size.width * crop.width) / 100), size.width - left),
            ),
            height: Math.max(
                1,
                Math.min(Math.round((size.height * crop.height) / 100), size.height - top),
            ),
        })
    }

    const scale = Math.min(
        1,
        limits.maxImageDimension / ((size.width * crop.width) / 100),
        limits.maxImageDimension / ((size.height * crop.height) / 100),
    )
    const width = Math.max(1, Math.floor(size.width * scale))
    const height = Math.max(1, Math.floor(size.height * scale))
    const source = await load(input).resize({ width, height, fit: 'fill' }).toBuffer()

    const canvasWidth = Math.max(1, Math.round((width * crop.width) / 100))
    const canvasHeight = Math.max(1, Math.round((height * crop.height) / 100))
    // Posun obrázku na plátně: kladný = odsazení, záporný = část obrázku je mimo plátno.
    const offsetX = Math.round((width * -crop.x) / 100)
    const offsetY = Math.round((height * -crop.y) / 100)
    const left = Math.max(0, -offsetX)
    const top = Math.max(0, -offsetY)
    const visibleWidth = Math.min(width - left, canvasWidth - Math.max(0, offsetX))
    const visibleHeight = Math.min(height - top, canvasHeight - Math.max(0, offsetY))

    const canvas = sharp({
        create: { width: canvasWidth, height: canvasHeight, channels: 4, background: TRANSPARENT },
    })

    if (visibleWidth < 1 || visibleHeight < 1) {
        return sharp(await canvas.png().toBuffer())
    }

    const visible = await sharp(source)
        .extract({ left, top, width: visibleWidth, height: visibleHeight })
        .toBuffer()

    // Sharp neumí složit a dál transformovat v jednom průchodu, mezivýsledek je PNG s alfou.
    return sharp(
        await canvas
            .composite([{ input: visible, left: Math.max(0, offsetX), top: Math.max(0, offsetY) }])
            .png()
            .toBuffer(),
    )
}

const encode = (pipeline: Sharp, format: ImageFormat, quality: number): Sharp => {
    switch (format) {
        case 'webp': {
            return pipeline.webp({ quality })
        }
        case 'jpg': {
            // JPEG neumí průhlednost, bez zploštění by okraje byly černé.
            return pipeline.flatten({ background: '#ffffff' }).jpeg({ quality, mozjpeg: true })
        }
        case 'png': {
            return pipeline.png()
        }
        case 'avif': {
            // Stupnice kvality AVIF je posunutá proti WebP, stejné číslo by soubor zbytečně zvětšilo.
            return pipeline.avif({ quality: Math.max(30, quality - 25), effort: 2 })
        }
    }
}

/** Varianta podle transformací z adresy: výřez, zmenšení (nikdy zvětšení), formát. */
export const processImage = async (input: Buffer, transforms: ImageTransforms) => {
    let pipeline = transforms.crop ? await applyCrop(input, transforms.crop) : load(input)

    if (transforms.width || transforms.height) {
        pipeline = pipeline.resize({
            width: transforms.width,
            height: transforms.height,
            fit: FITS[transforms.fit ?? DEFAULT_TRANSFORMS.fit],
            withoutEnlargement: true,
            // Okraje u `contain` průhledné, jinak by je Sharp vyplnil černou.
            background: TRANSPARENT,
        })
    }

    return encode(
        pipeline,
        transforms.format ?? DEFAULT_TRANSFORMS.format,
        transforms.quality ?? DEFAULT_TRANSFORMS.quality,
    ).toBuffer()
}

export const isTransformable = (mimeType: string) => TRANSFORMABLE_MIME_TYPES.includes(mimeType)

export const BASE_IMAGE_FILENAME = `_base.${baseImage.maxDimension}.webp`

/** Rozměry pracovní kopie, `null` když je originál dost malý (nebo GIF, kopie by byla statická). */
export const getBaseImageSize = (
    mimeType: string,
    size: { width: number | null; height: number | null },
): ImageSize | null => {
    if (!isTransformable(mimeType) || mimeType === 'image/gif' || !size.width || !size.height) {
        return null
    }

    const max = baseImage.maxDimension

    if (size.width <= max && size.height <= max) {
        return null
    }

    const scale = max / Math.max(size.width, size.height)

    return { width: Math.round(size.width * scale), height: Math.round(size.height * scale) }
}

/**
 * Stačí pracovní kopie na variantu bez ztráty kvality? Výřez je v procentech, takže z kopie
 * zbývá jen jeho podíl pixelů. Bez rozměru (jen převod formátu) se čeká plné rozlišení.
 */
export const baseImageSatisfies = (transforms: ImageTransforms, base: ImageSize) => {
    if (!transforms.width && !transforms.height) {
        return false
    }

    const availableWidth = base.width * ((transforms.crop?.width ?? 100) / 100)
    const availableHeight = base.height * ((transforms.crop?.height ?? 100) / 100)

    return (transforms.width ?? 0) <= availableWidth && (transforms.height ?? 0) <= availableHeight
}

export const generateBaseImage = (input: Buffer) =>
    load(input)
        .resize({
            width: baseImage.maxDimension,
            height: baseImage.maxDimension,
            fit: 'inside',
            withoutEnlargement: true,
        })
        .webp({ quality: baseImage.quality })
        .toBuffer()

/**
 * Obrázek bez metadat (EXIF s polohou, zařízení) ve stejném formátu, otočení z EXIF je už
 * v pixelech. Sharp metadata do výstupu bez `withMetadata()` nepřenáší.
 */
export const stripImageMetadata = async (input: Buffer, mimeType: string) => {
    const pipeline = load(input)

    switch (mimeType) {
        case 'image/jpeg': {
            return pipeline.jpeg({ quality: 92, mozjpeg: true }).toBuffer()
        }
        case 'image/png': {
            return pipeline.png().toBuffer()
        }
        case 'image/webp': {
            return pipeline.webp({ quality: 92 }).toBuffer()
        }
        default: {
            throw new Error(`Metadata nejde odstranit z typu ${mimeType}`)
        }
    }
}

/**
 * Šedý obrázek s ikonou místo souboru, který je v databázi, ale chybí v úložišti (sdílená
 * databáze mezi prostředími) nebo nejde dekódovat.
 */
export const generatePlaceholder = (transforms: ImageTransforms | null) => {
    const width = Math.min(transforms?.width ?? 400, limits.maxImageDimension)
    const height = Math.min(transforms?.height ?? 300, limits.maxImageDimension)
    const icon = Math.min(Math.max(Math.min(width, height) * 0.3, 16), 48) / 24
    const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#f3f4f6"/>
        <g transform="translate(${width / 2 - 12 * icon}, ${height / 2 - 12 * icon}) scale(${icon})" fill="none" stroke="#d1d5db" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <circle cx="8.5" cy="8.5" r="1.5"/>
            <polyline points="21 15 16 10 5 21"/>
        </g>
    </svg>`

    return encode(
        sharp(Buffer.from(svg)),
        transforms?.format ?? DEFAULT_TRANSFORMS.format,
        transforms?.quality ?? DEFAULT_TRANSFORMS.quality,
    ).toBuffer()
}
