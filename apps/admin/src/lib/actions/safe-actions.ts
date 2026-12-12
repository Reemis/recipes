import { createSafeActionClient } from 'next-safe-action'

import { defineAbilityFor, toUserRole, type AclAction, type AclSubject } from '@/lib/acl'
import { getServerSession } from '@/lib/auth/session'

/** Chyba, jejíž text se ukáže uživateli. Ostatní chyby (DB, knihovny) skončí obecnou hláškou. */
export class ActionError extends Error {}

/** Veřejné akce (aktivace pozvánky). Text chyby uvidí uživatel jen u `ActionError`. */
export const actionClient = createSafeActionClient({
    handleServerError: error => {
        if (error instanceof ActionError) {
            return error.message
        }

        console.error('[action]', error)

        return 'Nastala neočekávaná chyba, zkuste to prosím znovu'
    },
})

/** Akce pro přihlášeného uživatele. V `ctx` je uživatel a jeho oprávnění. */
export const authActionClient = actionClient.use(async ({ next }) => {
    const session = await getServerSession()

    if (!session) {
        throw new ActionError('Musíte být přihlášeni')
    }

    const ability = defineAbilityFor({ id: session.user.id, role: toUserRole(session.user.role) })

    return next({ ctx: { user: session.user, ability } })
})

/** Akce, která vyžaduje oprávnění (`protectedActionClient('update', 'User')`). */
export const protectedActionClient = (action: AclAction, subject: AclSubject) =>
    authActionClient.use(async ({ ctx, next }) => {
        if (ctx.ability.cannot(action, subject)) {
            throw new ActionError('Nedostatečná oprávnění')
        }

        return next({ ctx })
    })
