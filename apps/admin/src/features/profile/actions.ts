'use server'

import { revalidatePath } from 'next/cache'

import { users } from '@repo/data-access'

import { authActionClient } from '@/lib/actions/safe-actions'
import { urls } from '@/lib/urls'

import { updateProfileSchema } from './schema'

export const updateProfileAction = authActionClient
    .inputSchema(updateProfileSchema)
    .action(async ({ parsedInput: input, ctx }) => {
        await users.updateUser(ctx.user.id, { name: input.name })
        revalidatePath(urls.profile())
    })
