import type { FileContext } from '@repo/db/schema'

/** Limity, které zná i prohlížeč (kontrola před odesláním). Server je hlídá znovu. */
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024

/** Obrázky, které jde nahrát a které umí Sharp zpracovat na varianty. */
export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

export type ImageMimeType = (typeof IMAGE_MIME_TYPES)[number]

export const isImageMimeType = (value: string): value is ImageMimeType =>
    IMAGE_MIME_TYPES.some(type => type === value)

export const CONTEXT_MIME_TYPES: Record<FileContext, readonly ImageMimeType[]> = {
    avatar: IMAGE_MIME_TYPES,
}

/** Strana varianty avataru v px: avatar je nejvýš 52 px, i na displejích s 2× a 3× hustotou. */
export const AVATAR_SIZE = 256

export const formatBytes = (bytes: number) =>
    bytes < 1024 * 1024
        ? `${Math.max(1, Math.round(bytes / 1024))} kB`
        : `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',').replace(',0', '')} MB`
