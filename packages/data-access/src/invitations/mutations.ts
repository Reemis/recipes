import 'server-only'

import { db, eq, invitations, type UserRole } from '@repo/db'

import { generateToken, hashToken } from './token'

/** Vytvoří pozvánku a vrátí token do odkazu (v DB zůstane jen jeho hash). */
export const createInvitation = async (data: {
    email: string
    role: UserRole
    expiresAt: Date
    createdById: string
}) => {
    const token = generateToken()

    await db.insert(invitations).values({
        email: data.email.toLowerCase(),
        role: data.role,
        tokenHash: hashToken(token),
        expiresAt: data.expiresAt,
        createdById: data.createdById,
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

export const deleteInvitation = async (id: string) => {
    await db.delete(invitations).where(eq(invitations.id, id))
}

/** Po vzniku účtu smaže všechny pozvánky na jeho e-mail. */
export const deleteInvitationsByEmail = async (email: string) => {
    await db.delete(invitations).where(eq(invitations.email, email.toLowerCase()))
}
