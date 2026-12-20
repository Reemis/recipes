import { sql } from 'drizzle-orm'
import { index, pgTable, text, uniqueIndex, uuid, type AnyPgColumn } from 'drizzle-orm/pg-core'

import { createdAt, updatedAt, uuidPrimaryKey } from './common'

/**
 * Kategorie receptů ve dvou úrovních: hlavní (`parentId` je `null`) a podkategorie. Třetí úroveň
 * hlídá `categories.saveCategory`. Mazání je tvrdé, kategorie s podkategoriemi smazat nejde.
 */
export const categories = pgTable(
    'categories',
    {
        id: uuidPrimaryKey(),
        name: text('name').notNull(),
        parentId: uuid('parent_id').references((): AnyPgColumn => categories.id, {
            onDelete: 'restrict',
        }),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    table => [
        uniqueIndex('categories_name_unique').on(sql`lower(${table.name})`),
        index('categories_parent_id_idx').on(table.parentId),
    ],
)
