import * as z from 'zod'

import { FOOD_GROUPS } from '@repo/db/schema'

import { idSchema } from '@/lib/schemas'

export const saveFoodSchema = z.object({
    /** `null` = nová surovina. */
    id: idSchema.nullable(),
    name: z.string().trim().min(1, 'Zadejte název').max(60, 'Název může mít nejvýš 60 znaků'),
    group: z.enum(FOOD_GROUPS, 'Vyberte skupinu'),
    isStaple: z.boolean(),
})
export type SaveFoodData = z.infer<typeof saveFoodSchema>

export const foodIdSchema = z.object({ id: idSchema })
