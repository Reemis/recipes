'use server'

import { revalidatePath } from 'next/cache'

import { tags } from '@repo/data-access'

import { ActionError, defineAction } from '@/lib/actions/define-action'
import { urls } from '@/lib/urls'

import { saveTagSchema, tagIdSchema } from './schema'

const NOT_FOUND = 'Štítek neexistuje'

/** Založení (`id` je `null`) i úprava. */
export const saveTagAction = defineAction({ name: 'tags.save', permission: ['update', 'Tag'] })
    .inputSchema(saveTagSchema)
    .action(async ({ parsedInput: input }) => {
        const result = await tags.saveTag(input)

        if (result !== 'ok') {
            throw new ActionError(
                result === 'name-taken' ? 'Štítek s tímto názvem už existuje' : NOT_FOUND,
            )
        }

        revalidatePath(urls.tags())
    })

export const deleteTagAction = defineAction({ name: 'tags.delete', permission: ['delete', 'Tag'] })
    .inputSchema(tagIdSchema)
    .action(async ({ parsedInput: input }) => {
        if (!(await tags.deleteTag(input.id))) {
            throw new ActionError(NOT_FOUND)
        }

        revalidatePath(urls.tags())
    })
