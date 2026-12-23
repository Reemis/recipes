import 'server-only'

import { db, type foods } from '@repo/db'

export type FoodItem = Pick<typeof foods.$inferSelect, 'id' | 'name' | 'group' | 'inPantry'>

/** Suroviny podle české abecedy. */
export const getFoods = async (): Promise<FoodItem[]> => {
    const rows = await db.query.foods.findMany({
        columns: { id: true, name: true, group: true, inPantry: true },
    })

    return rows.sort((a, b) => a.name.localeCompare(b.name, 'cs'))
}
