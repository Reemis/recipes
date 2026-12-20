export { db } from './client'
export * from './schema'
// Aplikace berou operátory odsud, aby používaly stejnou instanci drizzle-orm jako schéma.
export {
    and,
    desc,
    eq,
    gt,
    gte,
    inArray,
    isNotNull,
    isNull,
    lt,
    lte,
    ne,
    notInArray,
    or,
    sql,
    type SQL,
} from 'drizzle-orm'
export type { PgColumn } from 'drizzle-orm/pg-core'
