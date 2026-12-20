export { db } from './client'
export * from './schema'
// Aplikace berou operátory odsud, aby používaly stejnou instanci drizzle-orm jako schéma.
export { and, desc, eq, gt, isNull, ne, sql } from 'drizzle-orm'
