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
    const filename = transforms
        ? buildVariantFilename(filenameStem(file.filename), transforms)
        : file.filename

    return `${FILES_ROUTE}/${file.hashPath}/${encodeURIComponent(filename)}`
}
