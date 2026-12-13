import 'server-only'

import { db, eq, filePreviousPaths, files } from '@repo/db'

export type FileRecord = typeof files.$inferSelect

export const getFileById = async (id: string): Promise<FileRecord | null> =>
    (await db.query.files.findFirst({ where: eq(files.id, id) })) ?? null

export const getFileByHashPath = async (hashPath: string): Promise<FileRecord | null> =>
    (await db.query.files.findFirst({ where: eq(files.hashPath, hashPath) })) ?? null

/** Aktuální soubor, jehož obsah dřív ležel pod `hashPath` (před nahrazením). */
export const getFileByPreviousHashPath = async (hashPath: string): Promise<FileRecord | null> => {
    const [row] = await db
        .select({ file: files })
        .from(filePreviousPaths)
        .innerJoin(files, eq(files.id, filePreviousPaths.fileId))
        .where(eq(filePreviousPaths.hashPath, hashPath))
        .limit(1)

    return row?.file ?? null
}
