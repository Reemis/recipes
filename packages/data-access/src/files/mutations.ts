import 'server-only'

import { and, db, eq, filePreviousPaths, files, isNull } from '@repo/db'

import type { FileRecord } from './reads'

export type FileContent = Pick<
    FileRecord,
    'hash' | 'hashPath' | 'filename' | 'mimeType' | 'size' | 'width' | 'height'
>

export type NewFile = FileContent & Pick<FileRecord, 'context' | 'uploadedById'>

export const createFile = async (data: NewFile): Promise<FileRecord> => {
    const [file] = await db.insert(files).values(data).returning()

    if (!file) {
        throw new Error('Záznam souboru se nepodařilo založit')
    }

    return file
}

/**
 * Nový obsah souboru (nový `hashPath`), starý `hashPath` se zapíše do historie, aby jeho adresy
 * vedly na nový obsah. `null`, když soubor neexistuje nebo je smazaný.
 */
export const replaceFileContent = async (
    fileId: string,
    content: FileContent,
): Promise<{ previous: FileRecord; updated: FileRecord } | null> =>
    db.transaction(async tx => {
        // FOR UPDATE: dvě souběžná nahrazení nesmí zapsat do historie stejnou výchozí verzi.
        const [previous] = await tx
            .select()
            .from(files)
            .where(and(eq(files.id, fileId), isNull(files.deletedAt)))
            .for('update')

        if (!previous) {
            return null
        }

        await tx.insert(filePreviousPaths).values({ hashPath: previous.hashPath, fileId })

        const [updated] = await tx
            .update(files)
            .set(content)
            .where(eq(files.id, fileId))
            .returning()

        if (!updated) {
            return null
        }

        return { previous, updated }
    })

/**
 * Smaže záznam souboru i historii jeho umístění. Vrací všechna umístění (aktuální i dřívější),
 * ať je volající smaže z úložiště. Odkaz z avataru se vynuluje cizím klíčem.
 */
export const deleteFile = async (fileId: string): Promise<string[]> =>
    db.transaction(async tx => {
        const previous = await tx
            .select({ hashPath: filePreviousPaths.hashPath })
            .from(filePreviousPaths)
            .where(eq(filePreviousPaths.fileId, fileId))
        const [deleted] = await tx
            .delete(files)
            .where(eq(files.id, fileId))
            .returning({ hashPath: files.hashPath })

        return deleted ? [deleted.hashPath, ...previous.map(row => row.hashPath)] : []
    })
