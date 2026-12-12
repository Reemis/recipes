import { createSafeActionClient } from 'next-safe-action'

import { defineAbilityFor, toUserRole, type AclAction, type AclSubject } from '@/lib/acl'
import { getServerSession } from '@/lib/auth/session'

/** Veřejné akce (aktivace pozvánky). Chyba z akce se ukáže uživateli jako text. */
export const actionClient = createSafeActionClient({
    handleServerError: error => {
        console.error('[action]', error)
        return error.message || 'Nastala neočekávaná chyba'
    },
})

/** Akce pro přihlášeného uživatele. V `ctx` je uživatel a jeho oprávnění. */
export const authActionClient = actionClient.use(async ({ next }) => {
    const session = await getServerSession()

    if (!session) {
        throw new Error('Musíte být přihlášeni')
    }

    const ability = defineAbilityFor({ id: session.user.id, role: toUserRole(session.user.role) })

    return next({ ctx: { user: session.user, ability } })
})

/** Akce, která vyžaduje oprávnění (`protectedActionClient('update', 'User')`). */
export const protectedActionClient = (action: AclAction, subject: AclSubject) =>
    authActionClient.use(async ({ ctx, next }) => {
        if (ctx.ability.cannot(action, subject)) {
            throw new Error('Nedostatečná oprávnění')
        }

        return next({ ctx })
    })
