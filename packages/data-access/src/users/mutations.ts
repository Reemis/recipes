import 'server-only'

import {
    and,
    db,
    eq,
    files,
    isNull,
    ne,
    sessions,
    users,
    verifications,
    type UserRole,
} from '@repo/db'
import type { CropArea, StoredFile } from '@repo/files'

import type { NewFile } from '../files/mutations'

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
            .set({ deletedAt: new Date(), pendingEmail: null })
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

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]

/** Zamkne uživatele, ať souběžné změny avataru (dvě záložky, dvojklik) jdou po sobě. */
const lockAvatar = async (tx: Transaction, userId: string) => {
    const [row] = await tx
        .select({ fileId: users.avatarFileId })
        .from(users)
        .where(eq(users.id, userId))
        .for('update')

    return row?.fileId ?? null
}

/**
 * Založí záznam nahrané fotky a nastaví ji jako avatar, obojí v jedné transakci. Vrací ID
 * dřívějšího souboru avataru, aby ho volající smazal.
 */
export const replaceUserAvatar = async (
    userId: string,
    avatar: { file: NewFile; crop: CropArea; image: string },
): Promise<string | null> =>
    db.transaction(async tx => {
        const previousFileId = await lockAvatar(tx, userId)
        const [file] = await tx.insert(files).values(avatar.file).returning({ id: files.id })

        if (!file) {
            throw new Error('Záznam souboru se nepodařilo založit')
        }

        await tx
            .update(users)
            .set({ avatarFileId: file.id, avatarCrop: avatar.crop, image: avatar.image })
            .where(eq(users.id, userId))

        return previousFileId
    })

/**
 * Nový výřez stávajícího avataru. Soubor se čte až pod zámkem, souběžné nahrání nové fotky tak
 * nejde přepsat starým souborem. `toImage` sestaví adresu varianty, `null` = avatar není.
 */
export const updateUserAvatarCrop = async (
    userId: string,
    crop: CropArea,
    toImage: (file: StoredFile) => string,
): Promise<string | null> =>
    db.transaction(async tx => {
        const fileId = await lockAvatar(tx, userId)
        const file = fileId
            ? await tx.query.files.findFirst({
                  columns: { hashPath: true, filename: true },
                  where: eq(files.id, fileId),
              })
            : null

        if (!file) {
            return null
        }

        const image = toImage(file)

        await tx.update(users).set({ avatarCrop: crop, image }).where(eq(users.id, userId))

        return image
    })

/** Odebere avatar. Vrací ID jeho souboru, aby ho volající smazal. */
export const removeUserAvatar = async (userId: string): Promise<string | null> =>
    db.transaction(async tx => {
        const fileId = await lockAvatar(tx, userId)

        await tx
            .update(users)
            .set({ avatarFileId: null, avatarCrop: null, image: null })
            .where(eq(users.id, userId))

        return fileId
    })

/**
 * Zahájí změnu e-mailu: uloží novou adresu a čas žádosti. Čas je zaokrouhlený dolů na sekundy
 * jako `iat` v odkazech better-auth, ať odkaz vydaný ve stejné sekundě platí. Starší odkazy
 * (i pro jinou adresu) tím přestanou platit.
 */
export const startEmailChange = async (userId: string, newEmail: string) => {
    const requestedAt = new Date(Math.floor(Date.now() / 1000) * 1000)

    await db
        .update(users)
        .set({ pendingEmail: newEmail.toLowerCase(), emailChangeRequestedAt: requestedAt })
        .where(eq(users.id, userId))
}

/** Zruší rozpracovanou změnu e-mailu, odkazy z e-mailů přestanou platit. */
export const cancelEmailChange = async (userId: string) => {
    await db.update(users).set({ pendingEmail: null }).where(eq(users.id, userId))
}

/**
 * Dokončí změnu e-mailu (adresu už přepsal better-auth): smaže rozpracovanou změnu a odhlásí
 * ostatní zařízení. Session, ze které uživatel změnu potvrdil, zůstane.
 */
export const finishEmailChange = async (userId: string, keepSessionToken: string | null) => {
    await db.transaction(async tx => {
        await tx.update(users).set({ pendingEmail: null }).where(eq(users.id, userId))
        await tx
            .delete(sessions)
            .where(
                keepSessionToken
                    ? and(eq(sessions.userId, userId), ne(sessions.token, keepSessionToken))
                    : eq(sessions.userId, userId),
            )
    })
}
