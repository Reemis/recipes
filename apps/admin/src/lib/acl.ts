import {
    AbilityBuilder,
    createMongoAbility,
    type ForcedSubject,
    type MongoAbility,
} from '@casl/ability'
import { isUserRole, type UserRole } from '@repo/db/schema'

export { subject } from '@casl/ability'

export type AclAction = 'read' | 'create' | 'update' | 'delete'
export type AclSubject = 'User' | 'Category' | 'Tag' | 'Food'

type UserRecord = { id: string } & ForcedSubject<'User'>

export type Ability = MongoAbility<[AclAction, AclSubject | UserRecord]>

export const ROLE_LABELS: Record<UserRole, string> = {
    SUPERADMIN: 'Superadmin',
    ADMIN: 'Admin',
}

/** Role ze session (better-auth ji vrací jako `string`). Neznámá hodnota = nejnižší role. */
export const toUserRole = (value: string | null | undefined): UserRole =>
    value && isUserRole(value) ? value : 'ADMIN'

/**
 * Pravidla podle role. Podmínky s `id` platí jen při kontrole konkrétního záznamu
 * (`ability.can('update', subject('User', { id }), 'role')`), kontrola typu (`'User'`) je ignoruje.
 */
export const defineAbilityFor = (user: { id: string; role: UserRole }) => {
    const { can, cannot, build } = new AbilityBuilder<Ability>(createMongoAbility)

    can('read', 'User')
    // Obsah kuchařky spravují obě role.
    can(['read', 'create', 'update', 'delete'], ['Category', 'Tag', 'Food'])

    if (user.role === 'SUPERADMIN') {
        can(['create', 'update', 'delete'], 'User')
        // Deaktivace = zápis do `deletedAt`, vlastní heslo jen přes profil
        cannot('update', 'User', ['role', 'deletedAt', 'password'], { id: user.id })
    }

    return build()
}
