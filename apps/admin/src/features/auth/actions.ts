'use server'

import { invitations, users } from '@repo/data-access'

import { ActionError, definePublicAction } from '@/lib/actions/define-action'
import { auth } from '@/lib/auth/config'

import { activateAccountSchema } from './schema'

const ACCOUNT_EXISTS = 'Účet s tímto e-mailem už existuje'

/** Aktivace účtu z odkazu v pozvánce (veřejná akce, ověřuje token). */
export const activateAccountAction = definePublicAction({ name: 'auth.activateAccount' })
    .inputSchema(activateAccountSchema)
    .action(async ({ parsedInput: input }) => {
        const invitation = await invitations.getValidInvitationByToken(input.token)

        if (!invitation) {
            throw new ActionError('Pozvánka neexistuje nebo vypršela')
        }

        if (await users.getUserByEmail(invitation.email)) {
            throw new ActionError(ACCOUNT_EXISTS)
        }

        // Volání ze serveru: zákaz registrace přes HTTP v auth/config se ho netýká.
        const { user } = await auth.api.signUpEmail({
            body: { email: invitation.email, password: input.password, name: input.name },
        })

        // S `autoSignIn: false` vrací better-auth u existujícího e-mailu úspěch s vymyšleným
        // uživatelem (ochrana proti zjišťování účtů). Při souběžné aktivaci tak účet nemusel vzniknout.
        const created = await users.getUserByEmail(invitation.email)

        if (created?.id !== user.id) {
            throw new ActionError(ACCOUNT_EXISTS)
        }

        await invitations.completeInvitation({
            userId: user.id,
            email: invitation.email,
            role: invitation.role,
        })
    })
