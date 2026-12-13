import {
    DEFAULT_TRANSFORMS,
    isImageFit,
    isImageFormat,
    type CropArea,
    type ImageTransforms,
} from './types'

const SIZE_PATTERN = /^(\d*)x(\d*)$/
const QUALITY_PATTERN = /^q(\d+)$/
const CROP_PATTERN = /^crop_(-?\d+)_(-?\d+)_(\d+)_(\d+)$/

type TransformKind = 'size' | 'quality' | 'crop' | 'fit'

export type ParsedVariant = {
    /** Název bez transformací a přípony (může obsahovat tečky). */
    name: string
    /** `null` = originál. */
    transforms: ImageTransforms | null
    extension: string
}

type PartialTransforms = {
    width?: number
    height?: number
    quality?: number
    crop?: CropArea
    fit?: ImageTransforms['fit']
}

/** Jedna část názvu jako transformace, nebo `null`, když jí není (či je druh už obsazený). */
const readTransformPart = (
    part: string,
    transforms: PartialTransforms,
    seen: TransformKind[],
): TransformKind | null => {
    const size = SIZE_PATTERN.exec(part)

    if (size && (size[1] || size[2]) && !seen.includes('size')) {
        if (size[1]) {
            transforms.width = Number(size[1])
        }

        if (size[2]) {
            transforms.height = Number(size[2])
        }

        return 'size'
    }

    const quality = QUALITY_PATTERN.exec(part)

    if (quality && !seen.includes('quality')) {
        const value = Number(quality[1])

        if (value < 1 || value > 100) {
            return null
        }

        transforms.quality = value

        return 'quality'
    }

    const crop = CROP_PATTERN.exec(part)

    if (crop && !seen.includes('crop')) {
        transforms.crop = {
            x: Number(crop[1]),
            y: Number(crop[2]),
            width: Number(crop[3]),
            height: Number(crop[4]),
        }

        return 'crop'
    }

    if (isImageFit(part) && !seen.includes('fit')) {
        transforms.fit = part

        return 'fit'
    }

    return null
}

/**
 * Název souboru z adresy varianty: `foto.160x160.cover.q80.webp`. Transformace se čtou od konce
 * (každý druh nejvýš jednou), zbytek je název i s tečkami, takže `banner.v2.jpg` je originál.
 * Meze hodnot tu kontrolované nejsou, hlídá je server.
 */
export const parseVariantFilename = (filename: string): ParsedVariant => {
    const parts = filename.split('.')

    if (parts.length < 2) {
        return { name: filename, transforms: null, extension: '' }
    }

    const extension = (parts.pop() ?? '').toLowerCase()
    const transforms: PartialTransforms = {}
    const seen: TransformKind[] = []

    // První část zůstává vždy názvem.
    while (parts.length > 1) {
        const kind = readTransformPart(parts[parts.length - 1] ?? '', transforms, seen)

        if (!kind) {
            break
        }

        seen.push(kind)
        parts.pop()
    }

    const name = parts.join('.')

    if (seen.length === 0) {
        return { name, transforms: null, extension }
    }

    const hasSize = Boolean(transforms.width || transforms.height)
    const fit = transforms.fit ?? (hasSize ? DEFAULT_TRANSFORMS.fit : undefined)

    return {
        name,
        extension,
        transforms: {
            ...transforms,
            ...(fit ? { fit } : {}),
            format: isImageFormat(extension) ? extension : DEFAULT_TRANSFORMS.format,
            quality: transforms.quality ?? DEFAULT_TRANSFORMS.quality,
        },
    }
}

/**
 * Název varianty: `foto.160x160.crop_10_0_80_100.cover.q80.webp`. Výchozí fit a kvalita se
 * vynechávají, takže stejná varianta má vždy stejný název (a jedno místo v cache). Jen převod
 * formátu je samotná přípona (`foto.avif`).
 */
export const buildVariantFilename = (name: string, transforms: ImageTransforms) => {
    const parts = [name]

    if (transforms.width || transforms.height) {
        parts.push(`${transforms.width ?? ''}x${transforms.height ?? ''}`)
    }

    if (transforms.crop) {
        const { x, y, width, height } = transforms.crop
        parts.push(`crop_${x}_${y}_${width}_${height}`)
    }

    if (transforms.fit && transforms.fit !== DEFAULT_TRANSFORMS.fit) {
        parts.push(transforms.fit)
    }

    const format = transforms.format ?? DEFAULT_TRANSFORMS.format

    // PNG je bezeztrátové, kvalita by jen rozmnožila shodné soubory v cache.
    if (
        format !== 'png' &&
        transforms.quality &&
        transforms.quality !== DEFAULT_TRANSFORMS.quality
    ) {
        parts.push(`q${transforms.quality}`)
    }

    parts.push(format)

    return parts.join('.')
}

/** Název bez poslední přípony (`foto.v2.jpg` → `foto.v2`). */
export const filenameStem = (filename: string) => {
    const lastDot = filename.lastIndexOf('.')

    return lastDot > 0 ? filename.slice(0, lastDot) : filename
}
