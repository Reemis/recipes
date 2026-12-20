import 'server-only'

import { db, eq, invitations, users, type UserRole } from '@repo/db'

import { generateToken, hashToken } from './token'

/**
 * Vytvoří pozvánku a vrátí token do odkazu (v DB zůstane jen jeho hash). Vypršelou pozvánku
 * na stejný e-mail nahradí, e-mail je v tabulce unikátní.
 */
export const createInvitation = async (data: {
    email: string
    role: UserRole
    expiresAt: Date
    createdById: string
}) => {
    const token = generateToken()
    const values = {
        email: data.email.toLowerCase(),
        role: data.role,
        tokenHash: hashToken(token),
        expiresAt: data.expiresAt,
        createdById: data.createdById,
    }

    await db
        .insert(invitations)
        .values(values)
        .onConflictDoUpdate({
            target: invitations.email,
            set: { ...values, createdAt: new Date() },
        })

    return token
}

/** Nový token a platnost pro znovu odeslanou pozvánku. Starý odkaz tím přestane platit. */
export const renewInvitation = async (id: string, expiresAt: Date) => {
    const token = generateToken()

    await db
        .update(invitations)
        .set({ tokenHash: hashToken(token), expiresAt })
        .where(eq(invitations.id, id))

    return token
}

/** Role, kterou účet dostane při aktivaci. Token ani platnost se nemění. */
export const updateInvitationRole = async (id: string, role: UserRole) => {
    await db.update(invitations).set({ role }).where(eq(invitations.id, id))
}

/** Vrací `false`, když pozvánka neexistovala. */
export const deleteInvitation = async (id: string) => {
    const deleted = await db
        .delete(invitations)
        .where(eq(invitations.id, id))
        .returning({ id: invitations.id })

    return deleted.length > 0
}

/** Po založení účtu z pozvánky: role z pozvánky a smazání pozvánky v jedné transakci. */
export const completeInvitation = async (data: {
    userId: string
    email: string
    role: UserRole
}) => {
    await db.transaction(async tx => {
        // Odkaz z pozvánky přišel na tento e-mail, adresa je tím ověřená.
        await tx
            .update(users)
            .set({ role: data.role, emailVerified: true })
            .where(eq(users.id, data.userId))
        await tx.delete(invitations).where(eq(invitations.email, data.email.toLowerCase()))
    })
}
