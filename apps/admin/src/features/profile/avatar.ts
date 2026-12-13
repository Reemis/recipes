import 'server-only'

import * as z from 'zod'

import { files, users } from '@repo/data-access'
import { getFileUrl, type CropArea, type ImageTransforms } from '@repo/files'

import { deleteStoredFile, removeStored, storeUpload } from '@/lib/files/upload'
import { validateTransforms } from '@/lib/files/validators'

/** Varianta avataru: čtverec 256 px (avatar je nejvýš 52 px, i na displejích s 2× a 3× hustotou). */
const avatarTransforms = (crop: CropArea): ImageTransforms => ({
    width: 256,
    height: 256,
    fit: 'cover',
    crop,
})

export const cropSchema = z
    .object({ x: z.int(), y: z.int(), width: z.int(), height: z.int() })
    .refine(crop => validateTransforms({ crop }).valid, 'Neplatný výřez fotky')

export type AvatarResult = { ok: true; image: string | null } | { ok: false; error: string }

/** Starý soubor avataru už nikde není, smaže se z databáze i z disku. Úklid uložení neshodí. */
const deletePreviousAvatar = async (fileId: string | null) => {
    if (fileId) {
        await deleteStoredFile(fileId).catch((error: unknown) =>
            console.error('[avatar] Starý avatar se nepodařilo smazat:', error),
        )
    }
}

/**
 * Nová fotka s výřezem, nebo jen nový výřez stávající fotky (`file` je `null`). Do `users.image`
 * jde adresa varianty, kterou čte session i `UserAvatar`.
 */
export const saveAvatar = async (
    userId: string,
    file: File | null,
    crop: CropArea,
): Promise<AvatarResult> => {
    if (!file) {
        const current = await users.getUserAvatar(userId)

        if (!current) {
            return { ok: false, error: 'Nejdřív nahrajte fotku.' }
        }

        const image = getFileUrl(current.file, avatarTransforms(crop))

        await users.setUserAvatar(userId, { fileId: current.file.id, crop, image })

        return { ok: true, image }
    }

    const stored = await storeUpload(file, 'avatar')

    if (!stored.ok) {
        return stored
    }

    // Bez záznamu v databázi by soubor zůstal v úložišti osiřelý.
    const record = await files
        .createFile({ ...stored.content, context: 'avatar', uploadedById: userId })
        .catch(async (error: unknown) => {
            await removeStored(stored.content.hashPath)
            throw error
        })
    const image = getFileUrl(record, avatarTransforms(crop))
    const previousFileId = await users.setUserAvatar(userId, { fileId: record.id, crop, image })

    await deletePreviousAvatar(previousFileId)

    return { ok: true, image }
}

export const removeAvatar = async (userId: string) => {
    await deletePreviousAvatar(await users.setUserAvatar(userId, null))
}
