import 'server-only'

import { db, eq, foods, type FoodGroup } from '@repo/db'

import { isUniqueViolation } from '../pg-errors'

export type SaveFoodResult = 'ok' | 'not-found' | 'name-taken'

/** Založí (`id` je `null`) nebo upraví surovinu. */
export const saveFood = async ({
    id,
    ...data
}: {
    id: string | null
    name: string
    group: FoodGroup
    inPantry: boolean
}): Promise<SaveFoodResult> => {
    try {
        if (!id) {
            await db.insert(foods).values(data)

            return 'ok'
        }

        const updated = await db
            .update(foods)
            .set(data)
            .where(eq(foods.id, id))
            .returning({ id: foods.id })

        return updated.length > 0 ? 'ok' : 'not-found'
    } catch (error) {
        if (isUniqueViolation(error)) {
            return 'name-taken'
        }

        throw error
    }
}

/** `false`, když surovina neexistuje. */
export const setFoodInPantry = async (id: string, inPantry: boolean) => {
    const updated = await db
        .update(foods)
        .set({ inPantry })
        .where(eq(foods.id, id))
        .returning({ id: foods.id })

    return updated.length > 0
}

/** `false`, když surovina neexistuje. */
export const deleteFood = async (id: string) => {
    const deleted = await db.delete(foods).where(eq(foods.id, id)).returning({ id: foods.id })

    return deleted.length > 0
}
