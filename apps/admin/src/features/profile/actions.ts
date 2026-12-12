'use server'

import { APIError } from 'better-auth/api'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'

import { users } from '@repo/data-access'

import { authActionClient } from '@/lib/actions/safe-actions'
import { auth } from '@/lib/auth/config'
import { urls } from '@/lib/urls'

import { changePasswordSchema, updateProfileSchema } from './schema'

export const updateProfileAction = authActionClient
    .inputSchema(updateProfileSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        await users.updateUser(ctx.user.id, { name: input.name })
        revalidatePath(urls.profile())
    })

/** Změna hesla. Ostatní přihlášení (jiná zařízení) se ukončí, aktuální zůstane. */
export const changePasswordAction = authActionClient
    .inputSchema(changePasswordSchema)
    .action(async ({ parsedInput: input }) => {
        try {
            await auth.api.changePassword({
                body: {
                    currentPassword: input.currentPassword,
                    newPassword: input.newPassword,
                    revokeOtherSessions: true,
                },
                headers: await headers(),
            })
        } catch (error) {
            if (error instanceof APIError && error.body?.code === 'INVALID_PASSWORD') {
                throw new Error('Současné heslo není správné')
            }

            throw error
        }
    })
