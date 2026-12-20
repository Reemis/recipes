import 'server-only'

import { db, type tags } from '@repo/db'

export type TagItem = Pick<typeof tags.$inferSelect, 'id' | 'name' | 'color' | 'createdAt'>

/** Štítky podle české abecedy. */
export const getTags = async (): Promise<TagItem[]> => {
    const rows = await db.query.tags.findMany({
        columns: { id: true, name: true, color: true, createdAt: true },
    })

    return rows.sort((a, b) => a.name.localeCompare(b.name, 'cs'))
}
