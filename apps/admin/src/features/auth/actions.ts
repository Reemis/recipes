'use server'

import { invitations, users } from '@repo/data-access'

import { actionClient } from '@/lib/actions/safe-actions'
import { auth } from '@/lib/auth/config'

import { activateAccountSchema } from './schema'

/** Aktivace účtu z odkazu v pozvánce (veřejná akce, ověřuje token). */
export const activateAccountAction = actionClient
    .inputSchema(activateAccountSchema)
    .action(async ({ parsedInput: input }) => {
        const invitation = await invitations.getValidInvitationByToken(input.token)

        if (!invitation) {
            throw new Error('Pozvánka neexistuje nebo vypršela')
        }

        if (await users.getUserByEmail(invitation.email)) {
            throw new Error('Účet s tímto e-mailem už existuje')
        }

        // Volání ze serveru: zákaz registrace přes HTTP v auth/config se ho netýká.
        const { user } = await auth.api.signUpEmail({
            body: { email: invitation.email, password: input.password, name: input.name },
        })

        await users.updateUser(user.id, { role: invitation.role })
        await invitations.deleteInvitationsByEmail(invitation.email)
    })
