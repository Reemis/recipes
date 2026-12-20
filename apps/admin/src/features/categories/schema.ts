import * as z from 'zod'

import { idSchema } from '@/lib/schemas'

export const saveCategorySchema = z.object({
    /** `null` = nová kategorie. */
    id: idSchema.nullable(),
    name: z.string().trim().min(1, 'Zadejte název').max(60, 'Název může mít nejvýš 60 znaků'),
    /** Prázdný řetězec (volba v selectu) = hlavní kategorie. */
    parentId: z.union([z.literal(''), idSchema]),
})
export type SaveCategoryData = z.infer<typeof saveCategorySchema>

export const categoryIdSchema = z.object({ id: idSchema })
