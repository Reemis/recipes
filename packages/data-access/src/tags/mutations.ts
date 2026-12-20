import 'server-only'

import { db, eq, tags, type TagColor } from '@repo/db'

import { isUniqueViolation } from '../pg-errors'

export type SaveTagResult = 'ok' | 'not-found' | 'name-taken'

/** Založí (`id` je `null`) nebo upraví štítek. */
export const saveTag = async ({
    id,
    ...data
}: {
    id: string | null
    name: string
    color: TagColor
}): Promise<SaveTagResult> => {
    try {
        if (!id) {
            await db.insert(tags).values(data)

            return 'ok'
        }

        const updated = await db
            .update(tags)
            .set(data)
            .where(eq(tags.id, id))
            .returning({ id: tags.id })

        return updated.length > 0 ? 'ok' : 'not-found'
    } catch (error) {
        if (isUniqueViolation(error)) {
            return 'name-taken'
        }

        throw error
    }
}

/** `false`, když štítek neexistuje. */
export const deleteTag = async (id: string) => {
    const deleted = await db.delete(tags).where(eq(tags.id, id)).returning({ id: tags.id })

    return deleted.length > 0
}
