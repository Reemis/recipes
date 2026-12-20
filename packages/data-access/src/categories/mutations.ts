import 'server-only'

import { categories, db, eq, inArray } from '@repo/db'

import { isReferencedViolation, isUniqueViolation } from '../pg-errors'

/** `invalid-parent`: nadřazená neexistuje nebo by vznikla třetí úroveň. */
export type SaveCategoryResult = 'ok' | 'not-found' | 'invalid-parent' | 'name-taken'

export type DeleteCategoryResult = 'ok' | 'not-found' | 'has-children'

/** Založí (`id` je `null`) nebo upraví kategorii. Hlídá dvě úrovně a jedinečný název. */
export const saveCategory = async ({
    id,
    ...data
}: {
    id: string | null
    name: string
    parentId: string | null
}): Promise<SaveCategoryResult> => {
    try {
        return await db.transaction(async tx => {
            if (data.parentId) {
                // FOR UPDATE: souběžné přesuny nesmí dohromady složit třetí úroveň. Řazení podle
                // id brání vzájemnému zablokování dvou přesunů.
                const locked = await tx
                    .select({ id: categories.id, parentId: categories.parentId })
                    .from(categories)
                    .where(inArray(categories.id, [data.parentId, ...(id ? [id] : [])]))
                    .orderBy(categories.id)
                    .for('update')
                const parent = locked.find(category => category.id === data.parentId)
                const child = id
                    ? await tx.query.categories.findFirst({
                          columns: { id: true },
                          where: eq(categories.parentId, id),
                      })
                    : undefined

                if (!parent || parent.parentId || parent.id === id || child) {
                    return 'invalid-parent'
                }
            }

            if (!id) {
                await tx.insert(categories).values(data)

                return 'ok'
            }

            const updated = await tx
                .update(categories)
                .set(data)
                .where(eq(categories.id, id))
                .returning({ id: categories.id })

            return updated.length > 0 ? 'ok' : 'not-found'
        })
    } catch (error) {
        if (isUniqueViolation(error)) {
            return 'name-taken'
        }

        throw error
    }
}

export const deleteCategory = async (id: string): Promise<DeleteCategoryResult> => {
    try {
        const deleted = await db
            .delete(categories)
            .where(eq(categories.id, id))
            .returning({ id: categories.id })

        return deleted.length > 0 ? 'ok' : 'not-found'
    } catch (error) {
        if (isReferencedViolation(error)) {
            return 'has-children'
        }

        throw error
    }
}
