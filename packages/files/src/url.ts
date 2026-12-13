import type { ImageTransforms, StoredFile } from './types'
import { buildVariantFilename, filenameStem } from './variant'

export const FILES_ROUTE = '/api/files'

/**
 * Adresa souboru, s transformacemi adresa varianty, kterou server vyrobí při prvním požadavku.
 *
 * @example
 * getFileUrl(file) // /api/files/01/9a/019a…/foto.jpg
 * getFileUrl(file, { width: 160, height: 160, fit: 'cover' }) // …/foto.160x160.cover.webp
 */
export const getFileUrl = (file: StoredFile, transforms?: ImageTransforms) => {
    const base = `${FILES_ROUTE}/${file.hashPath}`

    // SVG je vektor, transformace by server stejně ignoroval.
    if (!transforms || file.filename.toLowerCase().endsWith('.svg')) {
        return `${base}/${encodeURIComponent(file.filename)}`
    }

    const variant = buildVariantFilename(filenameStem(file.filename), transforms)

    return `${base}/${encodeURIComponent(variant)}`
}
