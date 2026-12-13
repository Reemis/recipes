import 'server-only'

import { and, db, eq, isNull, sessions, users, verifications, type UserRole } from '@repo/db'
import type { CropArea } from '@repo/files'

/** `last-superadmin`: akce by odebrala posledního aktivního Superadmina. */
export type UserMutationResult = 'ok' | 'not-found' | 'last-superadmin'

const activeSuperadmins = and(eq(users.role, 'SUPERADMIN'), isNull(users.deletedAt))

export const updateUser = async (
    id: string,
    data: { name?: string; role?: UserRole },
): Promise<UserMutationResult> =>
    db.transaction(async tx => {
        if (data.role === 'ADMIN') {
            // FOR UPDATE: dvě souběžné akce nesmí odebrat roli dvěma posledním Superadminům.
            const superadmins = await tx
                .select({ id: users.id })
                .from(users)
                .where(activeSuperadmins)
                .for('update')

            if (superadmins.length > 0 && superadmins.every(row => row.id === id)) {
                return 'last-superadmin'
            }
        }

        const updated = await tx
            .update(users)
            .set(data)
            .where(eq(users.id, id))
            .returning({ id: users.id })

        return updated.length > 0 ? 'ok' : 'not-found'
    })

/** Nastaví `deletedAt` a smaže všechny session, takže je uživatel hned odhlášený. */
export const deactivateUser = async (id: string): Promise<UserMutationResult> =>
    db.transaction(async tx => {
        // FOR UPDATE: dva Superadmini se nesmí souběžně deaktivovat navzájem.
        const superadmins = await tx
            .select({ id: users.id })
            .from(users)
            .where(activeSuperadmins)
            .for('update')

        if (superadmins.length > 0 && superadmins.every(row => row.id === id)) {
            return 'last-superadmin'
        }

        const updated = await tx
            .update(users)
            .set({ deletedAt: new Date() })
            .where(and(eq(users.id, id), isNull(users.deletedAt)))
            .returning({ id: users.id })

        if (updated.length === 0) {
            return 'not-found'
        }

        await tx.delete(sessions).where(eq(sessions.userId, id))

        return 'ok'
    })

export const reactivateUser = async (id: string): Promise<UserMutationResult> => {
    const updated = await db
        .update(users)
        .set({ deletedAt: null })
        .where(eq(users.id, id))
        .returning({ id: users.id })

    return updated.length > 0 ? 'ok' : 'not-found'
}

/**
 * Smaže dříve vygenerované odkazy pro obnovu hesla uživatele. better-auth ukládá u obnovy hesla
 * do `value` id uživatele a jiné ověření (e-mail, magic link) aplikace nepoužívá.
 */
export const deletePasswordResetTokens = async (userId: string) => {
    await db.delete(verifications).where(eq(verifications.value, userId))
}

/**
 * Nastaví avatar (soubor, výřez a adresu varianty), `null` ho odebere. Vrací ID dřívějšího
 * souboru avataru, aby ho volající mohl smazat i z úložiště.
 */
export const setUserAvatar = async (
    userId: string,
    avatar: { fileId: string; crop: CropArea; image: string } | null,
): Promise<string | null> =>
    db.transaction(async tx => {
        const [current] = await tx
            .select({ fileId: users.avatarFileId })
            .from(users)
            .where(eq(users.id, userId))
            .for('update')

        await tx
            .update(users)
            .set({
                avatarFileId: avatar?.fileId ?? null,
                avatarCrop: avatar?.crop ?? null,
                image: avatar?.image ?? null,
            })
            .where(eq(users.id, userId))

        const previousFileId = current?.fileId ?? null

        return previousFileId === avatar?.fileId ? null : previousFileId
    })
