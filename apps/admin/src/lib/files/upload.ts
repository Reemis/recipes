import 'server-only'

import { createHash, randomUUID } from 'node:crypto'

import { files } from '@repo/data-access'
import type { FileContext } from '@repo/db/schema'

import { filesConfig } from './config'
import {
    BASE_IMAGE_PATH,
    generateBaseImage,
    getBaseImageSize,
    readImageSize,
    stripImageMetadata,
} from './images'
import { createStorage } from './storage'
import {
    detectMimeType,
    toBasename,
    validateFilename,
    validateFileSize,
    withMimeExtension,
} from './validators'

export const storage = {
    originals: createStorage(filesConfig.paths.originals),
    cache: createStorage(filesConfig.paths.cache),
}

export type UploadResult = { ok: true; content: files.FileContent } | { ok: false; error: string }

const UNREADABLE_IMAGE = 'Obrázek se nepodařilo načíst.'

/**
 * Uloží nahraný obrázek do úložiště (záznam v databázi zakládá volající). Kontroly: velikost,
 * typ podle obsahu, název, rozlišení. Velkým obrázkům rovnou vytvoří pracovní kopii.
 */
export const storeUpload = async (file: File, context: FileContext): Promise<UploadResult> => {
    if (file.size === 0) {
        return { ok: false, error: 'Soubor je prázdný.' }
    }

    const sizeResult = validateFileSize(file.size)

    if (!sizeResult.valid) {
        return { ok: false, error: sizeResult.error }
    }

    const contextConfig = filesConfig.contexts[context]
    let buffer = Buffer.from(await file.arrayBuffer())
    const mime = await detectMimeType(buffer, contextConfig.mimeTypes)

    if (!mime.valid) {
        return { ok: false, error: mime.error }
    }

    const filename = withMimeExtension(toBasename(file.name) || 'soubor', mime.mimeType)
    const filenameResult = validateFilename(filename)

    if (!filenameResult.valid) {
        return { ok: false, error: filenameResult.error }
    }

    // Hlavička se přečte bez dekódování, rozlišení se tak ověří dřív, než obrázek zabere paměť.
    const imageSize = await readImageSize(buffer).catch(() => null)

    if (!imageSize) {
        return { ok: false, error: UNREADABLE_IMAGE }
    }

    if (imageSize.width * imageSize.height > contextConfig.maxPixels) {
        return {
            ok: false,
            error: `Obrázek má příliš vysoké rozlišení, nejvýš ${contextConfig.maxPixels / 1_000_000} Mpx.`,
        }
    }

    // Poškozený obrázek (useknutý JPEG) má čitelnou hlavičku, selže až dekódování.
    if (contextConfig.stripMetadata) {
        const stripped = await stripImageMetadata(buffer, mime.mimeType).catch(() => null)

        if (!stripped) {
            return { ok: false, error: UNREADABLE_IMAGE }
        }

        buffer = stripped
    }

    // Náhodné UUID, první čtyři znaky rozloží soubory do podsložek.
    const id = randomUUID()
    const hashPath = `${id.slice(0, 2)}/${id.slice(2, 4)}/${id}`

    await storage.originals.save(`${hashPath}/${filename}`, buffer)

    // Bez pracovní kopie se varianty vyrobí z originálu, upload kvůli ní neselže.
    if (getBaseImageSize(imageSize)) {
        try {
            await storage.cache.save(
                `${hashPath}/${BASE_IMAGE_PATH}`,
                await generateBaseImage(buffer),
            )
        } catch (error) {
            console.error('[files] Pracovní kopii se nepodařilo vytvořit:', error)
        }
    }

    return {
        ok: true,
        content: {
            hash: createHash('sha256').update(buffer).digest('hex'),
            hashPath,
            filename,
            mimeType: mime.mimeType,
            size: buffer.length,
            width: imageSize.width,
            height: imageSize.height,
        },
    }
}

/** Smaže obsah z úložiště: originál i všechny varianty. */
export const removeStored = async (hashPath: string) => {
    await Promise.all([
        storage.originals.removeDirectory(hashPath),
        storage.cache.removeDirectory(hashPath),
    ])
}

/**
 * Smaže soubor z databáze i z úložiště, včetně obsahu před nahrazením. Používaný soubor smazat
 * nejde (vyhodí chybu).
 */
export const deleteStoredFile = (fileId: string) =>
    files.deleteFile(fileId, async hashPaths => {
        await Promise.all(hashPaths.map(removeStored))
    })

/**
 * Nový obsah souboru se zachováním ID a míst použití. Nový obsah dostane nové umístění, staré
 * se zapíše do historie a adresy na něj (i varianty) server přesměruje. Starý obsah se z disku
 * smaže hned. Uložené adresy variant (`users.image`) zůstávají na starém umístění a jdou přes
 * přesměrování, volající je má přepsat.
 */
export const replaceFile = async (
    fileId: string,
    file: File,
): Promise<{ ok: true; file: files.FileRecord } | { ok: false; error: string }> => {
    const current = await files.getFileById(fileId)

    if (!current) {
        return { ok: false, error: 'Soubor neexistuje nebo byl smazán.' }
    }

    const stored = await storeUpload(file, current.context)

    if (!stored.ok) {
        return stored
    }

    // Bez záznamu v databázi by nový obsah zůstal v úložišti osiřelý.
    const replaced = await files
        .replaceFileContent(fileId, stored.content)
        .catch(async (error: unknown) => {
            await removeStored(stored.content.hashPath)
            throw error
        })

    if (!replaced) {
        await removeStored(stored.content.hashPath)

        return { ok: false, error: 'Soubor neexistuje nebo byl smazán.' }
    }

    await removeStored(replaced.previous.hashPath).catch((error: unknown) =>
        console.error('[files] Starý obsah se nepodařilo smazat:', error),
    )

    return { ok: true, file: replaced.updated }
}
