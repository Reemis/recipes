import { sql } from 'drizzle-orm'
import { check, index, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core'

import { users } from './auth'
import { createdAt, deletedAt, updatedAt, uuidPrimaryKey } from './common'

/** Účel souboru, určuje povolené typy (`apps/admin/src/lib/files/config.ts`). */
export const FILE_CONTEXTS = ['avatar'] as const

export type FileContext = (typeof FILE_CONTEXTS)[number]

export const isFileContext = (value: string): value is FileContext =>
    FILE_CONTEXTS.some(context => context === value)

/**
 * Nahrané soubory. Obsah leží v úložišti pod `hashPath` (`ab/cd/<uuid>/<filename>`), varianty
 * obrázků vznikají na vyžádání z adresy. Nahrazení obsahu dá souboru nový `hashPath`, starý se
 * zapíše do `file_previous_paths` a jeho adresy se přesměrují.
 */
export const files = pgTable(
    'files',
    {
        id: uuidPrimaryKey(),
        /** SHA-256 obsahu, zároveň ETag. */
        hash: text('hash').notNull(),
        hashPath: text('hash_path').notNull().unique(),
        filename: text('filename').notNull(),
        mimeType: text('mime_type').notNull(),
        size: integer('size').notNull(),
        width: integer('width'),
        height: integer('height'),
        context: text('context').$type<FileContext>().notNull(),
        uploadedById: uuid('uploaded_by_id')
            .notNull()
            .references(() => users.id),
        alt: text('alt'),
        deletedAt: deletedAt(),
        createdAt: createdAt(),
        updatedAt: updatedAt(),
    },
    table => [
        check(
            'files_context_check',
            sql.raw(`context in (${FILE_CONTEXTS.map(context => `'${context}'`).join(', ')})`),
        ),
        index('files_uploaded_by_id_idx').on(table.uploadedById),
    ],
)

/** Umístění obsahu před nahrazením. Adresy s ním server přesměruje na aktuální obsah. */
export const filePreviousPaths = pgTable(
    'file_previous_paths',
    {
        hashPath: text('hash_path').primaryKey(),
        fileId: uuid('file_id')
            .notNull()
            .references(() => files.id, { onDelete: 'cascade' }),
        createdAt: createdAt(),
    },
    table => [index('file_previous_paths_file_id_idx').on(table.fileId)],
)
