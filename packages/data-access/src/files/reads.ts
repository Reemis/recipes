import 'server-only'

import { and, db, eq, filePreviousPaths, files, isNull } from '@repo/db'

export type FileRecord = typeof files.$inferSelect

export const getFileById = async (id: string): Promise<FileRecord | null> =>
    (await db.query.files.findFirst({ where: and(eq(files.id, id), isNull(files.deletedAt)) })) ??
    null

export const getFileByHashPath = async (hashPath: string): Promise<FileRecord | null> =>
    (await db.query.files.findFirst({
        where: and(eq(files.hashPath, hashPath), isNull(files.deletedAt)),
    })) ?? null

/** Aktuální soubor, jehož obsah dřív ležel pod `hashPath` (před nahrazením). */
export const getFileByPreviousHashPath = async (hashPath: string): Promise<FileRecord | null> => {
    const [row] = await db
        .select({ file: files })
        .from(filePreviousPaths)
        .innerJoin(files, eq(files.id, filePreviousPaths.fileId))
        .where(and(eq(filePreviousPaths.hashPath, hashPath), isNull(files.deletedAt)))
        .limit(1)

    return row?.file ?? null
}
