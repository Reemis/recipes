import { createSafeActionClient } from 'next-safe-action'
import * as z from 'zod'

import { defineAbilityFor, toUserRole, type AclAction, type AclSubject } from '@/lib/acl'
import { getServerSession } from '@/lib/auth/session'

/** Chyba, jejíž text se ukáže uživateli. Ostatní chyby (DB, knihovny) skončí obecnou hláškou. */
export class ActionError extends Error {}

type ActionName = `${string}.${string}`

/** `signed-in` jen pro akce nad vlastním účtem, jinak oprávnění z `lib/acl.ts`. */
type ActionPermission = 'signed-in' | readonly [AclAction, AclSubject]

const actionClient = createSafeActionClient({
    defineMetadataSchema: () => z.object({ name: z.string() }),
    handleServerError: (error, { metadata }) => {
        if (error instanceof ActionError) {
            return error.message
        }

        console.error(`[action] ${metadata.name}`, error)

        return 'Nastala neočekávaná chyba, zkuste to prosím znovu'
    },
})

const requireUser = async () => {
    const session = await getServerSession()

    if (!session) {
        throw new ActionError('Musíte být přihlášeni')
    }

    const { user } = session

    return { user, ability: defineAbilityFor({ id: user.id, role: toUserRole(user.role) }) }
}

type ActionDefinition = {
    /** Doména a operace (`users.deactivate`), pod tímto jménem je akce v logu chyb. */
    name: ActionName
    permission: ActionPermission
}

/**
 * Server akce pro přihlášeného uživatele, dál `.inputSchema(…).action(…)`. V `ctx` je uživatel
 * a jeho oprávnění. Kontroluje se před validací vstupu, hlášky tak nepovolanému neprozradí jeho
 * tvar. Pravidla pro konkrétní záznam (vlastní účet) patří do těla akce přes `ctx.ability`.
 */
export const defineAction = ({ name, permission }: ActionDefinition) =>
    actionClient.metadata({ name }).use(async ({ next }) => {
        const ctx = await requireUser()

        if (permission !== 'signed-in' && ctx.ability.cannot(...permission)) {
            throw new ActionError('Nedostatečná oprávnění')
        }

        return next({ ctx })
    })

/** Akce bez přihlášení (aktivace pozvánky). Přístup si musí ověřit sama, třeba tokenem. */
export const definePublicAction = ({ name }: Pick<ActionDefinition, 'name'>) =>
    actionClient.metadata({ name })
