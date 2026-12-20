import 'server-only'

import { db, type categories } from '@repo/db'

export type CategoryItem = Pick<
    typeof categories.$inferSelect,
    'id' | 'name' | 'parentId' | 'createdAt'
>

export type CategoryWithChildren = CategoryItem & { children: CategoryItem[] }

/** Hlavní kategorie s podkategoriemi, obojí podle české abecedy. */
export const getCategoryTree = async (): Promise<CategoryWithChildren[]> => {
    const rows = await db.query.categories.findMany({
        columns: { id: true, name: true, parentId: true, createdAt: true },
    })
    const sorted = rows.sort((a, b) => a.name.localeCompare(b.name, 'cs'))

    return sorted
        .filter(category => category.parentId === null)
        .map(category => ({
            ...category,
            children: sorted.filter(child => child.parentId === category.id),
        }))
}
