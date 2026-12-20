import 'server-only'

import { db, eq, files, users } from '@repo/db'

import type { UserAdminListItem, UserProfile } from './projections'

const PROFILE_COLUMNS = {
    id: true,
    name: true,
    email: true,
    image: true,
    role: true,
    lastLoginAt: true,
    createdAt: true,
    deletedAt: true,
} as const

/**
 * Uživatelé (aktivní i deaktivovaní) a pozvánky (čekající i vypršelé) v jednom výpisu,
 * od nejnovějších. Vypršelé pozvánky zůstávají, aby je šlo znovu odeslat nebo smazat.
 */
export const getAllUsersWithInvitations = async (): Promise<UserAdminListItem[]> => {
    const now = new Date()
    const [userRows, invitationRows] = await Promise.all([
        db.query.users.findMany({ columns: PROFILE_COLUMNS }),
        db.query.invitations.findMany(),
    ])

    const userItems = userRows.map((user): UserAdminListItem => ({
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        role: user.role,
        status: user.deletedAt ? 'deactivated' : 'active',
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
        invitationId: null,
        invitationExpiresAt: null,
    }))

    const invitationItems = invitationRows.map((invitation): UserAdminListItem => ({
        id: `invitation-${invitation.id}`,
        name: '',
        email: invitation.email,
        image: null,
        role: invitation.role,
        status: invitation.expiresAt <= now ? 'expired' : 'pending',
        lastLoginAt: null,
        createdAt: invitation.createdAt,
        invitationId: invitation.id,
        invitationExpiresAt: invitation.expiresAt,
    }))

    return [...userItems, ...invitationItems].sort(
        (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    )
}

export const getUserById = async (id: string): Promise<UserProfile | null> =>
    (await db.query.users.findFirst({ columns: PROFILE_COLUMNS, where: eq(users.id, id) })) ?? null

export const getUserByEmail = async (email: string): Promise<UserProfile | null> =>
    (await db.query.users.findFirst({
        columns: PROFILE_COLUMNS,
        where: eq(users.email, email.toLowerCase()),
    })) ?? null

/** Avatar uživatele: soubor a výřez, ze kterých se skládá `users.image`. */
export const getUserAvatar = async (userId: string) => {
    const [row] = await db
        .select({ crop: users.avatarCrop, file: files })
        .from(users)
        .innerJoin(files, eq(files.id, users.avatarFileId))
        .where(eq(users.id, userId))
        .limit(1)

    return row ?? null
}

/** Rozpracovaná změna e-mailu, `null` když žádná není (nebo uživatel neexistuje). */
export const getEmailChange = async (userId: string) => {
    const user = await db.query.users.findFirst({
        columns: {
            email: true,
            emailVerified: true,
            pendingEmail: true,
            emailChangeRequestedAt: true,
        },
        where: eq(users.id, userId),
    })

    return user ?? null
}
