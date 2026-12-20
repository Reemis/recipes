'use server'

import { revalidatePath } from 'next/cache'

import { categories } from '@repo/data-access'

import { ActionError, defineAction } from '@/lib/actions/define-action'
import { urls } from '@/lib/urls'

import { categoryIdSchema, saveCategorySchema } from './schema'

const ERRORS: Record<
    Exclude<categories.SaveCategoryResult | categories.DeleteCategoryResult, 'ok'>,
    string
> = {
    'not-found': 'Kategorie neexistuje',
    'invalid-parent': 'Kategorii sem nelze zařadit, povoleny jsou nejvýše dvě úrovně',
    'name-taken': 'Kategorie s tímto názvem už existuje',
    'has-children': 'Kategorii nelze smazat, dokud obsahuje podkategorie',
}

/** Založení (`id` je `null`) i úprava. */
export const saveCategoryAction = defineAction({
    name: 'categories.save',
    permission: ['update', 'Category'],
})
    .inputSchema(saveCategorySchema)
    .action(async ({ parsedInput: input }) => {
        const result = await categories.saveCategory({ ...input, parentId: input.parentId || null })

        if (result !== 'ok') {
            throw new ActionError(ERRORS[result])
        }

        revalidatePath(urls.categories())
    })

export const deleteCategoryAction = defineAction({
    name: 'categories.delete',
    permission: ['delete', 'Category'],
})
    .inputSchema(categoryIdSchema)
    .action(async ({ parsedInput: input }) => {
        const result = await categories.deleteCategory(input.id)

        if (result !== 'ok') {
            throw new ActionError(ERRORS[result])
        }

        revalidatePath(urls.categories())
    })
