import { sql } from 'drizzle-orm'
import { boolean, check, integer, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core'

import { createdAt, updatedAt, uuidPrimaryKey } from './common'

/** Skupiny surovin v pořadí, v jakém se řadí nákupní seznam. Mražené se berou nakonec. */
export const FOOD_GROUPS = [
    'vegetable',
    'fruit',
    'bakery',
    'meat',
    'seafood',
    'dairy',
    'grain',
    'legume',
    'nut',
    'spice',
    'oil',
    'sweetener',
    'canned',
    'beverage',
    'frozen',
    'other',
] as const

export type FoodGroup = (typeof FOOD_GROUPS)[number]

/** Suroviny receptů. Mazání je tvrdé. */
export const foods = pgTable(
    'foods',
    {
        id: uuidPrimaryKey(),
        name: text('name').notNull(),
        group: text('food_group').$type<FoodGroup>().notNull().default('other'),
        /** Ve spíži: v náhledu nákupního seznamu předem odškrtnutá. */
        inPantry: boolean('in_pantry').notNull().default(false),
        /** Váha 100 ml, jen u základních surovin z migrace. Slouží ke sčítání lžic s gramy. */
        gramsPer100Ml: integer('grams_per_100_ml'),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    table => [
        uniqueIndex('foods_name_unique').on(sql`lower(${table.name})`),
        check(
            'foods_group_check',
            sql.raw(`food_group in (${FOOD_GROUPS.map(group => `'${group}'`).join(', ')})`),
        ),
        check('foods_grams_check', sql`${table.gramsPer100Ml} > 0`),
    ],
)
