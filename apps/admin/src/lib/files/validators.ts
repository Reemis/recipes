import 'server-only'

import { fileTypeFromBuffer } from 'file-type'

import type { ImageTransforms } from '@repo/files'

import { filesConfig, MIME_EXTENSIONS } from './config'
import { formatBytes, type ImageMimeType } from './limits'

export type ValidationResult = { valid: true } | { valid: false; error: string }

const { limits } = filesConfig

/** Z názvu od klienta jen poslední segment cesty, normalizovaný (`é` jako jeden znak). */
export const toBasename = (filename: string) =>
    (filename.split(/[/\\]/).pop() ?? '').trim().normalize('NFC')

/** Název je segment cesty v úložišti, nesmí z adresáře souboru vyskočit. */
export const validateFilename = (filename: string): ValidationResult => {
    if (filename === '' || filename === '.' || filename === '..') {
        return { valid: false, error: 'Neplatný název souboru.' }
    }

    if (/[/\\]/.test(filename)) {
        return { valid: false, error: 'Název souboru nesmí obsahovat lomítko.' }
    }

    // Řídicí znaky ASCII (0x00 až 0x1F a DEL).
    if (/[\x00-\x1f\x7f]/.test(filename)) {
        return { valid: false, error: 'Název souboru obsahuje nepovolené znaky.' }
    }

    if (Buffer.byteLength(filename, 'utf8') > limits.maxFilenameBytes) {
        return { valid: false, error: 'Název souboru je příliš dlouhý.' }
    }

    return { valid: true }
}

export const validateFileSize = (size: number): ValidationResult =>
    size > limits.maxFileSize
        ? {
              valid: false,
              error: `Soubor je příliš velký. Nejvýš ${formatBytes(limits.maxFileSize)}.`,
          }
        : { valid: true }

/**
 * Typ podle obsahu (magic bytes), ne podle přípony, a kontrola proti povoleným typům kontextu.
 * Obsah bez rozpoznatelného typu neprojde.
 */
export const detectMimeType = async (
    buffer: Buffer,
    allowed: readonly ImageMimeType[],
): Promise<{ valid: true; mimeType: ImageMimeType } | { valid: false; error: string }> => {
    const detected = await fileTypeFromBuffer(buffer)

    if (!detected) {
        return { valid: false, error: 'Typ souboru se nepodařilo rozpoznat.' }
    }

    const mimeType = allowed.find(type => type === detected.mime)

    if (!mimeType) {
        return { valid: false, error: 'Tento typ souboru tu nahrát nejde.' }
    }

    return { valid: true, mimeType }
}

/** Přípona podle skutečného typu, ať `foto.png` s obsahem JPEG nemá zavádějící název. */
export const withMimeExtension = (filename: string, mimeType: ImageMimeType) => {
    const extension = MIME_EXTENSIONS[mimeType]
    const lastDot = filename.lastIndexOf('.')
    const stem = lastDot > 0 ? filename.slice(0, lastDot) : filename
    const current = lastDot > 0 ? filename.slice(lastDot + 1).toLowerCase() : ''

    if (current === extension || (extension === 'jpg' && current === 'jpeg')) {
        return filename
    }

    return `${stem}.${extension}`
}

/**
 * Transformace z adresy `/api/files`. Routa je veřejná, bez stropu by jeden požadavek vyrobil
 * libovolně velké plátno. Výřez musí mít rozměr 1 až `maxCropPercent` a překrývat obrázek.
 */
export const validateTransforms = (transforms: ImageTransforms): ValidationResult => {
    const max = limits.maxImageDimension

    if ((transforms.width ?? 0) > max || (transforms.height ?? 0) > max) {
        return { valid: false, error: `Rozměr varianty je nejvýš ${max} px.` }
    }

    if (transforms.crop) {
        const { x, y, width, height } = transforms.crop
        const maxCrop = limits.maxCropPercent
        const sizeValid = width >= 1 && height >= 1 && width <= maxCrop && height <= maxCrop
        const overlaps = x < 100 && y < 100 && x + width > 0 && y + height > 0

        if (!sizeValid || !overlaps) {
            return { valid: false, error: 'Neplatný ořez obrázku.' }
        }
    }

    return { valid: true }
}
