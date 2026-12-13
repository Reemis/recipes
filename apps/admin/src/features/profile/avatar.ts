import 'server-only'

import * as z from 'zod'

import { users } from '@repo/data-access'
import { getFileUrl, type CropArea, type ImageTransforms } from '@repo/files'

import { AVATAR_SIZE } from '@/lib/files/limits'
import { deleteStoredFile, removeStored, storeUpload } from '@/lib/files/upload'
import { validateTransforms } from '@/lib/files/validators'

const avatarTransforms = (crop: CropArea): ImageTransforms => ({
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    fit: 'cover',
    crop,
})

/** Výřez z pole formuláře: JSON s celými procenty (`crop_x_y_w_h` v adrese varianty). */
export const cropFieldSchema = z
    .string()
    .transform((value, ctx) => {
        try {
            return JSON.parse(value)
        } catch {
            ctx.addIssue({ code: 'custom', message: 'Neplatný výřez fotky' })

            return z.NEVER
        }
    })
    .pipe(
        z
            .object({ x: z.int(), y: z.int(), width: z.int(), height: z.int() })
            .refine(crop => validateTransforms({ crop }).valid, 'Neplatný výřez fotky'),
    )

export type AvatarResult = { ok: true; image: string | null } | { ok: false; error: string }

/** Starý soubor avataru už nikde není, smaže se z databáze i z disku. Úklid uložení neshodí. */
const deletePreviousAvatar = async (fileId: string | null) => {
    if (fileId) {
        await deleteStoredFile(fileId).catch((error: unknown) =>
            console.error('[avatar] Starý avatar se nepodařilo smazat:', fileId, error),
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
        const image = await users.updateUserAvatarCrop(userId, crop, current =>
            getFileUrl(current, avatarTransforms(crop)),
        )

        return image ? { ok: true, image } : { ok: false, error: 'Nejdřív nahrajte fotku.' }
    }

    const stored = await storeUpload(file, 'avatar')

    if (!stored.ok) {
        return stored
    }

    const image = getFileUrl(stored.content, avatarTransforms(crop))

    // Bez záznamu v databázi by soubor zůstal v úložišti osiřelý.
    const previousFileId = await users
        .replaceUserAvatar(userId, {
            file: { ...stored.content, context: 'avatar', uploadedById: userId },
            crop,
            image,
        })
        .catch(async (error: unknown) => {
            await removeStored(stored.content.hashPath)
            throw error
        })

    await deletePreviousAvatar(previousFileId)

    return { ok: true, image }
}

export const removeAvatar = async (userId: string) => {
    await deletePreviousAvatar(await users.removeUserAvatar(userId))
}
