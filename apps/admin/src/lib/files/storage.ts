import 'server-only'

import { randomBytes } from 'node:crypto'
import { createReadStream, promises as fs } from 'node:fs'
import path from 'node:path'

/** Rozsah bajtů včetně `end`, jako HTTP `Range`. */
export type ByteRange = { start: number; end: number }

/** Úložiště v jedné složce na disku. Cesty jsou relativní (`ab/cd/<uuid>/foto.jpg`). */
export const createStorage = (root: string) => {
    const base = path.resolve(root)

    // Pojistka proti path traversal: výsledná cesta musí zůstat uvnitř úložiště.
    const resolve = (relative: string) => {
        const full = path.resolve(base, relative)

        if (!full.startsWith(base + path.sep)) {
            throw new Error(`Cesta mimo úložiště: ${relative}`)
        }

        return full
    }

    return {
        /**
         * Atomický zápis přes dočasný soubor a `rename`: souběžný čtenář nikdy neuvidí rozepsaný
         * soubor (varianty jdou ven s cache na rok).
         */
        save: async (relative: string, buffer: Buffer) => {
            const full = resolve(relative)
            // Krátká přípona, název varianty se tak vejde pod limit 255 B (`maxFilenameBytes`).
            const temporary = `${full}.tmp-${randomBytes(4).toString('hex')}`

            await fs.mkdir(path.dirname(full), { recursive: true })

            try {
                await fs.writeFile(temporary, buffer)
                await fs.rename(temporary, full)
            } catch (error) {
                await fs.rm(temporary, { force: true })
                throw error
            }
        },
        read: (relative: string) => fs.readFile(resolve(relative)),
        /** Čtení po kusech s ohledem na rychlost příjemce (soubor se nenačte celý do paměti). */
        readStream: (relative: string, range?: ByteRange) => {
            const stream = createReadStream(resolve(relative), range)
            const chunks = stream[Symbol.asyncIterator]()

            return new ReadableStream<Uint8Array>({
                pull: async controller => {
                    const { value, done } = await chunks.next()

                    if (done) {
                        controller.close()
                    } else {
                        controller.enqueue(value)
                    }
                },
                cancel: () => {
                    stream.destroy()
                },
            })
        },
        size: async (relative: string) => (await fs.stat(resolve(relative))).size,
        /** Počet souborů přímo ve složce, chybějící složka je prázdná. */
        countFiles: async (relative: string) => {
            const entries = await fs
                .readdir(resolve(relative), { withFileTypes: true })
                .catch((error: unknown) => {
                    if (isMissingFileError(error)) {
                        return []
                    }

                    throw error
                })

            return entries.filter(entry => entry.isFile()).length
        },
        removeDirectory: (relative: string) =>
            fs.rm(resolve(relative), { recursive: true, force: true }),
    }
}

export type Storage = ReturnType<typeof createStorage>

export const isMissingFileError = (error: unknown) =>
    error instanceof Error && 'code' in error && error.code === 'ENOENT'
