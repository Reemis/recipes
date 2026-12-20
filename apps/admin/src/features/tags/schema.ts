import * as z from 'zod'

import { TAG_COLORS } from '@repo/db/schema'

import { idSchema } from '@/lib/schemas'

export const saveTagSchema = z.object({
    /** `null` = nový štítek. */
    id: idSchema.nullable(),
    name: z.string().trim().min(1, 'Zadejte název').max(40, 'Název může mít nejvýš 40 znaků'),
    color: z.union(
        [z.enum(TAG_COLORS), z.templateLiteral(['#', z.string().regex(/^[0-9a-f]{6}$/)])],
        'Vyberte barvu',
    ),
})
export type SaveTagData = z.infer<typeof saveTagSchema>

export const tagIdSchema = z.object({ id: idSchema })
