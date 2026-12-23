'use server'

import { revalidatePath } from 'next/cache'

import { foods } from '@repo/data-access'

import { ActionError, defineAction } from '@/lib/actions/define-action'
import { urls } from '@/lib/urls'

import { foodIdSchema, foodPantrySchema, saveFoodSchema } from './schema'

const NOT_FOUND = 'Surovina neexistuje'

/** Založení (`id` je `null`) i úprava. */
export const saveFoodAction = defineAction({ name: 'foods.save', permission: ['update', 'Food'] })
    .inputSchema(saveFoodSchema)
    .action(async ({ parsedInput: input }) => {
        const result = await foods.saveFood(input)

        if (result !== 'ok') {
            throw new ActionError(
                result === 'name-taken' ? 'Surovina s tímto názvem už existuje' : NOT_FOUND,
            )
        }

        revalidatePath(urls.foods())
    })

export const setFoodInPantryAction = defineAction({
    name: 'foods.setInPantry',
    permission: ['update', 'Food'],
})
    .inputSchema(foodPantrySchema)
    .action(async ({ parsedInput: input }) => {
        if (!(await foods.setFoodInPantry(input.id, input.inPantry))) {
            throw new ActionError(NOT_FOUND)
        }

        revalidatePath(urls.foods())
    })

export const deleteFoodAction = defineAction({
    name: 'foods.delete',
    permission: ['delete', 'Food'],
})
    .inputSchema(foodIdSchema)
    .action(async ({ parsedInput: input }) => {
        if (!(await foods.deleteFood(input.id))) {
            throw new ActionError(NOT_FOUND)
        }

        revalidatePath(urls.foods())
    })
