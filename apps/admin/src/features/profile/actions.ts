'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'

import { invitations, rateLimits, users } from '@repo/data-access'

import { ActionError, defineAction } from '@/lib/actions/define-action'
import { auth } from '@/lib/auth/config'
import { urls } from '@/lib/urls'

import { changeEmailSchema, updateProfileSchema, verifyPasswordSchema } from './schema'

/** Pokusy o změnu e-mailu (i se špatným heslem) na uživatele za hodinu. */
const EMAIL_CHANGE_LIMIT = 5
const EMAIL_CHANGE_WINDOW_MS = 60 * 60 * 1000

/** Pokusy o ověření hesla na uživatele za minutu, stejně jako `/change-password` v better-auth. */
const VERIFY_PASSWORD_LIMIT = 5
const VERIFY_PASSWORD_WINDOW_MS = 60 * 1000

const isPasswordValid = async (password: string) =>
    auth.api.verifyPassword({ headers: await headers(), body: { password } }).then(
        () => true,
        () => false,
    )

export const updateProfileAction = defineAction({ name: 'profile.update', permission: 'signed-in' })
    .inputSchema(updateProfileSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        await users.updateUser(ctx.user.id, { name: input.name })
        revalidatePath(urls.profile())
    })

/**
 * První krok změny hesla: ověří současné heslo, ať se o překlepu ví dřív než po vyplnění nového.
 * Nic neodemyká, samotná změna (better-auth `/change-password`) heslo ověřuje znovu.
 */
export const verifyPasswordAction = defineAction({
    name: 'profile.verifyPassword',
    permission: 'signed-in',
})
    .inputSchema(verifyPasswordSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        const limited = await rateLimits.hitRateLimit(
            `verify-password:${ctx.user.id}`,
            VERIFY_PASSWORD_LIMIT,
            VERIFY_PASSWORD_WINDOW_MS,
        )

        if (limited) {
            throw new ActionError('Příliš mnoho pokusů. Zkuste to prosím za minutu.')
        }

        if (!(await isPasswordValid(input.currentPassword))) {
            throw new ActionError('Současné heslo není správné')
        }
    })

/**
 * Žádost o změnu e-mailu. Heslo se ověřuje znovu (změna citlivého údaje, OWASP ASVS), pokusy
 * mají limit na uživatele. better-auth pak pošle potvrzení na současnou adresu a po něm ověření
 * na novou, e-mail se změní až po obojím. Pro e-mail jiného účtu better-auth nic nepošle a vrátí
 * stejnou odpověď (nic neprozradí).
 */
export const requestEmailChangeAction = defineAction({
    name: 'profile.requestEmailChange',
    permission: 'signed-in',
})
    .inputSchema(changeEmailSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        const limited = await rateLimits.hitRateLimit(
            `email-change:${ctx.user.id}`,
            EMAIL_CHANGE_LIMIT,
            EMAIL_CHANGE_WINDOW_MS,
        )

        if (limited) {
            throw new ActionError('Příliš mnoho pokusů. Zkuste to prosím za hodinu.')
        }

        // Heslo před ostatními kontrolami, bez něj akce nic neprozradí.
        if (!(await isPasswordValid(input.password))) {
            throw new ActionError('Heslo není správné')
        }

        const current = await users.getEmailChange(ctx.user.id)

        // Bez ověřené adresy by better-auth vynechal potvrzení ze současného e-mailu.
        if (!current?.emailVerified) {
            throw new ActionError('E-mail nejde změnit, kontaktujte prosím správce')
        }

        if (input.newEmail === current.email) {
            throw new ActionError('Nový e-mail je stejný jako současný')
        }

        if (await invitations.hasActiveInvitation(input.newEmail)) {
            throw new ActionError('Na tento e-mail čeká pozvánka do administrace')
        }

        // Před odesláním: odkazy vydané od teď platí, starší žádosti přestanou.
        await users.startEmailChange(ctx.user.id, input.newEmail)
        await auth.api.changeEmail({
            headers: await headers(),
            body: {
                newEmail: input.newEmail,
                callbackURL: `${urls.profile()}?emailChange=confirmed`,
            },
        })

        revalidatePath(urls.profile())

        return { currentEmail: current.email }
    })

export const cancelEmailChangeAction = defineAction({
    name: 'profile.cancelEmailChange',
    permission: 'signed-in',
}).action(async ({ ctx }) => {
    await users.cancelEmailChange(ctx.user.id)
    revalidatePath(urls.profile())
})
