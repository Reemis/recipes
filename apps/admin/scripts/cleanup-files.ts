import { readdir, stat } from 'node:fs/promises'
import path from 'node:path'

import { db, files } from '@repo/db'

import { filesConfig } from '@/lib/files/config'
import { removeStored } from '@/lib/files/upload'

/** Mladší obsah může patřit právě běžícímu nahrávání, záznam v DB vzniká až po zápisu na disk. */
const MIN_AGE_MS = 60 * 60 * 1000

const remove = process.argv.includes('--delete')

/** Umístění `ab/cd/<uuid>` ve složce úložiště a čas jejich poslední změny. */
const listHashPaths = async (root: string) => {
    const entries = await readdir(root, { recursive: true, withFileTypes: true }).catch(() => [])
    const hashPaths = entries
        .filter(entry => entry.isDirectory())
        .map(entry => path.relative(root, path.join(entry.parentPath, entry.name)))
        .filter(relative => relative.split(path.sep).length === 3)

    return Promise.all(
        hashPaths.map(async hashPath => ({
            hashPath: hashPath.split(path.sep).join('/'),
            modifiedAt: (await stat(path.join(root, hashPath))).mtimeMs,
        })),
    )
}

// Obsah bez záznamu v databázi: pád procesu mezi zápisem na disk a do databáze, nebo smazání,
// po kterém se nepovedl úklid disku. Odkazy na něj nikde nejsou, adresa by vrátila 404.
const known = new Set(
    (await db.select({ hashPath: files.hashPath }).from(files)).map(row => row.hashPath),
)
const stored = [
    ...(await listHashPaths(filesConfig.paths.originals)),
    ...(await listHashPaths(filesConfig.paths.cache)),
]
const orphans = [
    ...new Set(
        stored
            .filter(
                entry => !known.has(entry.hashPath) && Date.now() - entry.modifiedAt > MIN_AGE_MS,
            )
            .map(entry => entry.hashPath),
    ),
]

for (const hashPath of orphans) {
    console.log(`${remove ? 'Mažu' : 'Osiřelé'}: ${hashPath}`)

    if (remove) {
        await removeStored(hashPath)
    }
}

console.log(
    orphans.length === 0
        ? 'Žádný osiřelý obsah.'
        : remove
          ? `Smazáno: ${orphans.length}.`
          : `Nalezeno: ${orphans.length}. Smazat jde přes --delete.`,
)

process.exit(0)
