import type { UserRole } from '@repo/db/schema'

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
    SUPERADMIN: 'Smí u uživatelů vše.',
    ADMIN: 'Uživatele smí jen prohlížet, roli mění Superadmin.',
}
