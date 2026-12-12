import type { users } from '@repo/data-access'
import { USER_ROLES } from '@repo/db/schema'

import { ROLE_LABELS } from '@/lib/acl'

export const USER_STATUS_LABELS: Record<users.UserStatus, string> = {
    active: 'Aktivní',
    deactivated: 'Deaktivovaný',
    pending: 'Pozvaný',
    expired: 'Pozvánka vypršela',
}

export const USER_STATUS_BADGE: Record<
    users.UserStatus,
    'success' | 'destructive' | 'info' | 'warning'
> = {
    active: 'success',
    deactivated: 'destructive',
    pending: 'info',
    expired: 'warning',
}

export const ROLE_OPTIONS = USER_ROLES.map(role => ({ value: role, label: ROLE_LABELS[role] }))
