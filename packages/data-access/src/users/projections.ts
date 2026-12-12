import type { UserRole } from '@repo/db'

export type UserStatus = 'active' | 'deactivated' | 'pending' | 'expired'

/** Položka ve výpisu uživatelů v adminu: uživatel nebo pozvánka. */
export type UserAdminListItem = {
    id: string
    name: string
    email: string
    image: string | null
    role: UserRole
    status: UserStatus
    lastLoginAt: Date | null
    createdAt: Date
    /** Jen u pozvánky, pro akce (znovu odeslat, smazat). */
    invitationId: string | null
    invitationExpiresAt: Date | null
}

export type UserProfile = {
    id: string
    name: string
    email: string
    image: string | null
    role: UserRole
    lastLoginAt: Date | null
    createdAt: Date
    deletedAt: Date | null
}
