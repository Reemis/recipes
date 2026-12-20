'use server'

import { randomBytes } from 'node:crypto'

import { revalidatePath } from 'next/cache'

import { invitations, users } from '@repo/data-access'
import { InvitationEmail, sendEmail } from '@repo/email'

import { env } from '@/env'
import { subject } from '@/lib/acl'
import { ActionError, defineAction } from '@/lib/actions/define-action'
import { auth } from '@/lib/auth/config'
import { urls } from '@/lib/urls'

import {
    createInvitationSchema,
    invitationIdSchema,
    updateInvitationRoleSchema,
    updateUserSchema,
    userIdSchema,
} from './schema'

const PASSWORD_RESET_LINK_EXPIRY_MS = 24 * 60 * 60 * 1000

const USER_MUTATION_ERRORS: Record<Exclude<users.UserMutationResult, 'ok'>, string> = {
    'not-found': 'Uživatel neexistuje',
    'last-superadmin': 'Musí zůstat alespoň jeden aktivní Superadmin',
}

const assertUserMutation = (result: users.UserMutationResult) => {
    if (result !== 'ok') {
        throw new ActionError(USER_MUTATION_ERRORS[result])
    }
}

/** Úprava jména a role. Vlastní roli změnit nejde. */
export const updateUserAction = defineAction({
    name: 'users.update',
    permission: ['update', 'User'],
})
    .inputSchema(updateUserSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        const existing = await users.getUserById(input.userId)

        if (!existing) {
            throw new ActionError('Uživatel neexistuje')
        }

        if (
            input.role !== existing.role &&
            ctx.ability.cannot('update', subject('User', { id: input.userId }), 'role')
        ) {
            throw new ActionError('Vlastní roli nelze změnit')
        }

        assertUserMutation(
            await users.updateUser(input.userId, { name: input.name, role: input.role }),
        )
        revalidatePath(urls.users())
    })

/** Deaktivace: uživatel se nepřihlásí a jeho session se ukončí. Sebe deaktivovat nejde. */
export const deactivateUserAction = defineAction({
    name: 'users.deactivate',
    permission: ['update', 'User'],
})
    .inputSchema(userIdSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        if (ctx.ability.cannot('update', subject('User', { id: input.userId }), 'deletedAt')) {
            throw new ActionError('Vlastní účet nelze deaktivovat')
        }

        assertUserMutation(await users.deactivateUser(input.userId))
        revalidatePath(urls.users())
    })

export const reactivateUserAction = defineAction({
    name: 'users.reactivate',
    permission: ['update', 'User'],
})
    .inputSchema(userIdSchema)
    .action(async ({ parsedInput: input }) => {
        assertUserMutation(await users.reactivateUser(input.userId))
        revalidatePath(urls.users())
    })

/**
 * Odkaz pro obnovu hesla k ručnímu předání, když e-mail nedorazí. Token se ukládá stejně
 * jako v better-auth `requestPasswordReset` (identifier `reset-password:<token>`), odkaz je
 * proto jednorázový a vede na běžnou stránku obnovy. Při aktualizaci better-auth ověřit formát.
 * Dřív vygenerované odkazy uživatele přestanou platit.
 */
export const createPasswordResetLinkAction = defineAction({
    name: 'users.createPasswordResetLink',
    permission: ['update', 'User'],
})
    .inputSchema(userIdSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        if (ctx.ability.cannot('update', subject('User', { id: input.userId }), 'password')) {
            throw new ActionError('Vlastní heslo změňte v profilu')
        }

        const user = await users.getUserById(input.userId)

        if (!user || user.deletedAt) {
            throw new ActionError('Uživatel neexistuje nebo je deaktivovaný')
        }

        const token = randomBytes(32).toString('hex')
        const expiresAt = new Date(Date.now() + PASSWORD_RESET_LINK_EXPIRY_MS)
        const { internalAdapter } = await auth.$context

        await users.deletePasswordResetTokens(user.id)
        await internalAdapter.createVerificationValue({
            identifier: `reset-password:${token}`,
            value: user.id,
            expiresAt,
        })

        return {
            url: `${env.NEXT_PUBLIC_ADMIN_URL}${urls.resetPassword()}?token=${token}`,
            expiresAt,
        }
    })

const INVITATION_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000
const INVITATION_RESEND_INTERVAL_MS = 60 * 1000

const getExpiryDate = () => new Date(Date.now() + INVITATION_EXPIRY_MS)

const getActivateUrl = (token: string) =>
    `${env.NEXT_PUBLIC_ADMIN_URL}${urls.activate()}?token=${token}`

const sendInvitationEmail = (email: string, token: string, invitedBy: string) => {
    const activateUrl = getActivateUrl(token)

    // Bez await: odeslání nesmí zdržet ani shodit akci, pozvánka v DB už je.
    void sendEmail(
        email,
        'Pozvánka do administrace receptů',
        InvitationEmail({
            invitedBy,
            activateUrl,
            expiresInDays: INVITATION_EXPIRY_MS / (24 * 60 * 60 * 1000),
        }),
    ).catch(error => console.error('[invitations] E-mail s pozvánkou selhal:', error))
}

/** Pozvánka e-mailem. Vypršelou pozvánku na stejný e-mail nahradí. */
export const createInvitationAction = defineAction({
    name: 'invitations.create',
    permission: ['create', 'User'],
})
    .inputSchema(createInvitationSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        if (await users.getUserByEmail(input.email)) {
            throw new ActionError('Uživatel s tímto e-mailem už existuje')
        }

        if (await invitations.hasActiveInvitation(input.email)) {
            throw new ActionError('Na tento e-mail už čeká pozvánka')
        }

        const token = await invitations.createInvitation({
            email: input.email,
            role: input.role,
            expiresAt: getExpiryDate(),
            createdById: ctx.user.id,
        })

        sendInvitationEmail(input.email, token, ctx.user.name)
        revalidatePath(urls.users())
    })

/** Pozvánka podle id. Když účet s jejím e-mailem mezitím vznikl, pozvánku smaže a skončí chybou. */
const getPendingInvitation = async (invitationId: string) => {
    const invitation = await invitations.getInvitationById(invitationId)

    if (!invitation) {
        throw new ActionError('Pozvánka neexistuje')
    }

    if (await users.getUserByEmail(invitation.email)) {
        await invitations.deleteInvitation(invitation.id)
        revalidatePath(urls.users())
        throw new ActionError('Uživatel s tímto e-mailem už existuje, pozvánka byla smazána')
    }

    return invitation
}

/**
 * Znovu odeslat s novým odkazem a platností, starý odkaz přestane platit. Nejvýš jednou za minutu,
 * čas posledního odeslání se pozná z platnosti (vždy 7 dní od odeslání).
 */
export const resendInvitationAction = defineAction({
    name: 'invitations.resend',
    permission: ['create', 'User'],
})
    .inputSchema(invitationIdSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        const invitation = await getPendingInvitation(input.invitationId)
        const lastSentAt = invitation.expiresAt.getTime() - INVITATION_EXPIRY_MS

        if (Date.now() - lastSentAt < INVITATION_RESEND_INTERVAL_MS) {
            throw new ActionError('Pozvánku lze znovu odeslat nejdříve za minutu')
        }

        const token = await invitations.renewInvitation(invitation.id, getExpiryDate())

        sendInvitationEmail(invitation.email, token, ctx.user.name)
        revalidatePath(urls.users())
    })

/**
 * Odkaz na aktivaci k ručnímu předání, bez e-mailu. V DB je jen hash tokenu, takže se
 * vygeneruje nový token a odkaz z už odeslaného e-mailu přestane platit.
 */
export const createInvitationLinkAction = defineAction({
    name: 'invitations.createLink',
    permission: ['create', 'User'],
})
    .inputSchema(invitationIdSchema)
    .action(async ({ parsedInput: input }) => {
        const invitation = await getPendingInvitation(input.invitationId)
        const expiresAt = getExpiryDate()
        const token = await invitations.renewInvitation(invitation.id, expiresAt)

        revalidatePath(urls.users())

        return { url: getActivateUrl(token), expiresAt }
    })

/** Role, kterou účet dostane při aktivaci. Odkaz z odeslaného e-mailu dál platí. */
export const updateInvitationRoleAction = defineAction({
    name: 'invitations.updateRole',
    permission: ['create', 'User'],
})
    .inputSchema(updateInvitationRoleSchema)
    .action(async ({ parsedInput: input }) => {
        const invitation = await getPendingInvitation(input.invitationId)

        await invitations.updateInvitationRole(invitation.id, input.role)
        revalidatePath(urls.users())
    })

export const deleteInvitationAction = defineAction({
    name: 'invitations.delete',
    permission: ['delete', 'User'],
})
    .inputSchema(invitationIdSchema)
    .action(async ({ parsedInput: input }) => {
        if (!(await invitations.deleteInvitation(input.invitationId))) {
            throw new ActionError('Pozvánka neexistuje')
        }

        revalidatePath(urls.users())
    })
