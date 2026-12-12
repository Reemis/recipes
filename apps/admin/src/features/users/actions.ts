'use server'

import { randomBytes } from 'node:crypto'

import { revalidatePath } from 'next/cache'

import { invitations, users } from '@repo/data-access'
import { InvitationEmail, sendEmail } from '@repo/email'

import { env } from '@/env'
import { subject } from '@/lib/acl'
import { protectedActionClient } from '@/lib/actions/safe-actions'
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

/** Úprava jména a role (vyžaduje update:User). Vlastní roli změnit nejde. */
export const updateUserAction = protectedActionClient('update', 'User')
    .inputSchema(updateUserSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        const existing = await users.getUserById(input.userId)

        if (!existing) {
            throw new Error('Uživatel neexistuje')
        }

        if (
            input.role !== existing.role &&
            ctx.ability.cannot('update', subject('User', { id: input.userId }), 'role')
        ) {
            throw new Error('Nemůžeš změnit vlastní roli')
        }

        await users.updateUser(input.userId, { name: input.name, role: input.role })
        revalidatePath(urls.users())
    })

/** Deaktivace: uživatel se nepřihlásí a jeho session se ukončí. Sebe deaktivovat nejde. */
export const deactivateUserAction = protectedActionClient('update', 'User')
    .inputSchema(userIdSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        if (ctx.ability.cannot('update', subject('User', { id: input.userId }), 'deletedAt')) {
            throw new Error('Nemůžeš deaktivovat sám sebe')
        }

        await users.deactivateUser(input.userId)
        revalidatePath(urls.users())
    })

export const reactivateUserAction = protectedActionClient('update', 'User')
    .inputSchema(userIdSchema)
    .action(async ({ parsedInput: input }) => {
        await users.reactivateUser(input.userId)
        revalidatePath(urls.users())
    })

/**
 * Odkaz pro obnovu hesla k ručnímu předání, když e-mail nedorazí. Token se ukládá stejně
 * jako v better-auth `requestPasswordReset` (identifier `reset-password:<token>`), odkaz je
 * proto jednorázový a vede na běžnou stránku obnovy. Při aktualizaci better-auth ověřit formát.
 */
export const createPasswordResetLinkAction = protectedActionClient('update', 'User')
    .inputSchema(userIdSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        if (ctx.ability.cannot('update', subject('User', { id: input.userId }), 'password')) {
            throw new Error('Vlastní heslo si změň v profilu')
        }

        const user = await users.getUserById(input.userId)

        if (!user || user.deletedAt) {
            throw new Error('Uživatel neexistuje nebo je deaktivovaný')
        }

        const token = randomBytes(32).toString('hex')
        const expiresAt = new Date(Date.now() + PASSWORD_RESET_LINK_EXPIRY_MS)
        const { internalAdapter } = await auth.$context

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

const INVITATION_EXPIRY_DAYS = 7

const getExpiryDate = () => new Date(Date.now() + INVITATION_EXPIRY_DAYS * 24 * 60 * 60 * 1000)

const getActivateUrl = (token: string) =>
    `${env.NEXT_PUBLIC_ADMIN_URL}${urls.activate()}?token=${token}`

const sendInvitationEmail = (email: string, token: string, invitedBy: string) => {
    const activateUrl = getActivateUrl(token)

    // Bez await: odeslání nesmí zdržet ani shodit akci, pozvánka v DB už je.
    void sendEmail(
        email,
        'Pozvánka do administrace receptů',
        InvitationEmail({ invitedBy, activateUrl, expiresInDays: INVITATION_EXPIRY_DAYS }),
    ).catch(error => console.error('[invitations] E-mail s pozvánkou selhal:', error))
}

/** Pozvánka e-mailem (vyžaduje create:User). */
export const createInvitationAction = protectedActionClient('create', 'User')
    .inputSchema(createInvitationSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        if (await users.getUserByEmail(input.email)) {
            throw new Error('Uživatel s tímto e-mailem už existuje')
        }

        if (await invitations.hasActiveInvitation(input.email)) {
            throw new Error('Na tento e-mail už čeká pozvánka')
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
        throw new Error('Pozvánka neexistuje')
    }

    if (await users.getUserByEmail(invitation.email)) {
        await invitations.deleteInvitation(invitation.id)
        revalidatePath(urls.users())
        throw new Error('Uživatel s tímto e-mailem už existuje, pozvánka byla smazána')
    }

    return invitation
}

/** Znovu odeslat s novým odkazem a platností. Starý odkaz přestane platit. */
export const resendInvitationAction = protectedActionClient('create', 'User')
    .inputSchema(invitationIdSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        const invitation = await getPendingInvitation(input.invitationId)
        const token = await invitations.renewInvitation(invitation.id, getExpiryDate())

        sendInvitationEmail(invitation.email, token, ctx.user.name)
        revalidatePath(urls.users())
    })

/**
 * Odkaz na aktivaci k ručnímu předání, bez e-mailu. V DB je jen hash tokenu, takže se
 * vygeneruje nový token a odkaz z už odeslaného e-mailu přestane platit.
 */
export const createInvitationLinkAction = protectedActionClient('create', 'User')
    .inputSchema(invitationIdSchema)
    .action(async ({ parsedInput: input }) => {
        const invitation = await getPendingInvitation(input.invitationId)
        const expiresAt = getExpiryDate()
        const token = await invitations.renewInvitation(invitation.id, expiresAt)

        revalidatePath(urls.users())

        return { url: getActivateUrl(token), expiresAt }
    })

/** Role, kterou účet dostane při aktivaci. Odkaz z odeslaného e-mailu dál platí. */
export const updateInvitationRoleAction = protectedActionClient('create', 'User')
    .inputSchema(updateInvitationRoleSchema)
    .action(async ({ parsedInput: input }) => {
        const invitation = await getPendingInvitation(input.invitationId)

        await invitations.updateInvitationRole(invitation.id, input.role)
        revalidatePath(urls.users())
    })

export const deleteInvitationAction = protectedActionClient('delete', 'User')
    .inputSchema(invitationIdSchema)
    .action(async ({ parsedInput: input }) => {
        await invitations.deleteInvitation(input.invitationId)
        revalidatePath(urls.users())
    })
