export const IMAGE_FITS = ['cover', 'contain', 'inside', 'exact'] as const

/** `exact` roztáhne obrázek přesně na rozměr bez zachování poměru stran. */
export type ImageFit = (typeof IMAGE_FITS)[number]

export const IMAGE_FORMATS = ['webp', 'jpg', 'png', 'avif'] as const

export type ImageFormat = (typeof IMAGE_FORMATS)[number]

/**
 * Výřez v procentech rozměrů zdroje, celá čísla. Záporný posun nebo rozměr nad 100 je
 * „zoom-out“: plátno větší než obrázek, okolí je průhledné.
 */
export type CropArea = {
    x: number
    y: number
    width: number
    height: number
}

export type ImageTransforms = {
    width?: number
    height?: number
    fit?: ImageFit
    quality?: number
    format?: ImageFormat
    crop?: CropArea
}

/** Co stačí k sestavení adresy souboru: umístění v úložišti a název originálu. */
export type StoredFile = {
    hashPath: string
    filename: string
}

export const DEFAULT_TRANSFORMS = {
    format: 'webp',
    quality: 85,
    fit: 'inside',
} as const satisfies { format: ImageFormat; quality: number; fit: ImageFit }

export const isImageFit = (value: string): value is ImageFit =>
    IMAGE_FITS.some(fit => fit === value)

export const isImageFormat = (value: string): value is ImageFormat =>
    IMAGE_FORMATS.some(format => format === value)
