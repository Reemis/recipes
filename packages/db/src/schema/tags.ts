import { sql } from 'drizzle-orm'
import { check, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core'

import { createdAt, updatedAt, uuidPrimaryKey } from './common'

/** Paleta štítků, odstíny jsou v `globals.css` (`data-tag-color`). */
export const TAG_COLORS = [
    'gray',
    'red',
    'orange',
    'yellow',
    'green',
    'teal',
    'blue',
    'purple',
    'pink',
] as const

export type TagPaletteColor = (typeof TAG_COLORS)[number]

export type HexColor = `#${string}`

/** Barva z palety, nebo vlastní jako `#rrggbb` malými písmeny. */
export type TagColor = TagPaletteColor | HexColor

/** Štítky receptů. Mazání je tvrdé. */
export const tags = pgTable(
    'tags',
    {
        id: uuidPrimaryKey(),
        name: text('name').notNull(),
        color: text('color').$type<TagColor>().notNull().default('gray'),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    table => [
        uniqueIndex('tags_name_unique').on(sql`lower(${table.name})`),
        check(
            'tags_color_check',
            sql.raw(
                `color in (${TAG_COLORS.map(color => `'${color}'`).join(', ')}) or color ~ '^#[0-9a-f]{6}$'`,
            ),
        ),
    ],
)
