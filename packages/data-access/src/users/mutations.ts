import 'server-only'

import { db, eq, sessions, users, type UserRole } from '@repo/db'

export const updateUser = async (id: string, data: { name?: string; role?: UserRole }) => {
    await db.update(users).set(data).where(eq(users.id, id))
}

/** Nastaví `deletedAt` a smaže všechny session, takže je uživatel hned odhlášený. */
export const deactivateUser = async (id: string) => {
    // Jedna transakce: deaktivovaný uživatel nesmí zůstat přihlášený, ani když smazání session selže.
    await db.transaction(async tx => {
        await tx.update(users).set({ deletedAt: new Date() }).where(eq(users.id, id))
        await tx.delete(sessions).where(eq(sessions.userId, id))
    })
}

export const reactivateUser = async (id: string) => {
    await db.update(users).set({ deletedAt: null }).where(eq(users.id, id))
}
