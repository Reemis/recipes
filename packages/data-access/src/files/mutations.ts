import 'server-only'

import { db, eq, filePreviousPaths, files } from '@repo/db'

import type { FileRecord } from './reads'

export type FileContent = Pick<
    FileRecord,
    'hash' | 'hashPath' | 'filename' | 'mimeType' | 'size' | 'width' | 'height'
>

export type NewFile = FileContent & Pick<FileRecord, 'context' | 'uploadedById'>

/**
 * Nový obsah souboru (nový `hashPath`), starý `hashPath` se zapíše do historie, aby jeho adresy
 * vedly na nový obsah. `null`, když soubor neexistuje.
 */
export const replaceFileContent = async (
    fileId: string,
    content: FileContent,
): Promise<{ previous: FileRecord; updated: FileRecord } | null> =>
    db.transaction(async tx => {
        // FOR UPDATE: dvě souběžná nahrazení nesmí zapsat do historie stejnou výchozí verzi.
        const [previous] = await tx.select().from(files).where(eq(files.id, fileId)).for('update')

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
 * Smaže soubor i historii jeho umístění. Používaný soubor (avatar) smazat nejde, cizí klíč
 * s `restrict` vyhodí chybu. Obsah z úložiště maže `removeContent` ještě uvnitř transakce: když
 * selže, záznam zůstane a mazání jde zopakovat.
 */
export const deleteFile = async (
    fileId: string,
    removeContent: (hashPaths: string[]) => Promise<void>,
) => {
    await db.transaction(async tx => {
        const previous = await tx
            .select({ hashPath: filePreviousPaths.hashPath })
            .from(filePreviousPaths)
            .where(eq(filePreviousPaths.fileId, fileId))
        const [deleted] = await tx
            .delete(files)
            .where(eq(files.id, fileId))
            .returning({ hashPath: files.hashPath })

        if (deleted) {
            await removeContent([deleted.hashPath, ...previous.map(row => row.hashPath)])
        }
    })
}
