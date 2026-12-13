import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import sharp from 'sharp'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    storageDir: '',
    files: {
        getFileById: vi.fn(),
        replaceFileContent: vi.fn(),
        deleteFile: vi.fn(),
    },
}))

mocks.storageDir = await mkdtemp(path.join(tmpdir(), 'recipes-upload-'))

vi.mock('@/env', () => ({ env: { FILES_STORAGE_DIR: mocks.storageDir } }))
vi.mock('@repo/data-access', () => ({ files: mocks.files }))

const { deleteStoredFile, replaceFile, storage, storeUpload } = await import('./upload')

const jpeg = (width: number, height: number) =>
    sharp({ create: { width, height, channels: 3, background: '#0a0' } })
        .jpeg()
        .withMetadata({ orientation: 6 })
        .toBuffer()

const exists = (relative: string) =>
    storage.originals.read(relative).then(
        () => true,
        () => false,
    )

const toFile = (buffer: Buffer, name: string) => new File([new Uint8Array(buffer)], name)

beforeEach(async () => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await rm(mocks.storageDir, { recursive: true, force: true })
})

afterAll(() => rm(mocks.storageDir, { recursive: true, force: true }))

describe('storeUpload', () => {
    it('uloží avatar bez metadat, s otočením, příponou podle obsahu a hashem', async () => {
        const result = await storeUpload(
            toFile(await jpeg(200, 100), 'C:\\fotky\\já.png'),
            'avatar',
        )

        if (!result.ok) {
            throw new Error(result.error)
        }

        const { content } = result

        expect(content.filename).toBe('já.jpg')
        expect(content.mimeType).toBe('image/jpeg')
        expect({ width: content.width, height: content.height }).toEqual({
            width: 100,
            height: 200,
        })
        expect(content.hashPath).toMatch(/^[0-9a-f]{2}\/[0-9a-f]{2}\/[0-9a-f-]{36}$/)
        expect(content.hash).toMatch(/^[0-9a-f]{64}$/)

        const stored = await storage.originals.read(`${content.hashPath}/${content.filename}`)

        expect(stored.length).toBe(content.size)
        expect((await sharp(stored).metadata()).exif).toBeUndefined()
    })

    it('velkému obrázku rovnou vytvoří pracovní kopii', async () => {
        const result = await storeUpload(toFile(await jpeg(100, 3000), 'velky.jpg'), 'avatar')

        if (!result.ok) {
            throw new Error(result.error)
        }

        expect(
            await storage.cache.read(`${result.content.hashPath}/base/2560.webp`).then(
                () => true,
                () => false,
            ),
        ).toBe(true)
    })

    it('odmítne nepovolený typ i soubor nad limit a nic neuloží', async () => {
        const text = await storeUpload(toFile(Buffer.from('<svg></svg>'), 'obrazek.png'), 'avatar')
        const large = await storeUpload(
            toFile(Buffer.alloc(16 * 1024 * 1024), 'velky.jpg'),
            'avatar',
        )

        expect(text).toEqual({ ok: false, error: 'Typ souboru se nepodařilo rozpoznat.' })
        expect(large).toEqual({ ok: false, error: 'Soubor je příliš velký. Nejvýš 15 MB.' })
        expect(await readdir(path.join(mocks.storageDir, 'originals')).catch(() => [])).toEqual([])
    })

    it('prázdný a poškozený obrázek odmítne srozumitelnou chybou', async () => {
        const broken = (await jpeg(400, 400)).subarray(0, 400)

        expect(await storeUpload(toFile(Buffer.alloc(0), 'prazdny.jpg'), 'avatar')).toEqual({
            ok: false,
            error: 'Soubor je prázdný.',
        })
        expect(await storeUpload(toFile(broken, 'poskozeny.jpg'), 'avatar')).toEqual({
            ok: false,
            error: 'Obrázek se nepodařilo načíst.',
        })
    })
})

describe('replaceFile', () => {
    const current = {
        id: 'soubor',
        context: 'avatar',
        mimeType: 'image/jpeg',
        hashPath: 'aa/bb/stary',
    }

    it('uloží nový obsah, zapíše ho do databáze a starý smaže z disku', async () => {
        await storage.originals.save('aa/bb/stary/foto.jpg', Buffer.from('stary'))
        mocks.files.getFileById.mockResolvedValue(current)
        mocks.files.replaceFileContent.mockImplementation(async (_id: string, content: object) => ({
            previous: current,
            updated: { ...current, ...content },
        }))

        const result = await replaceFile('soubor', toFile(await jpeg(50, 50), 'novy.jpg'))

        expect(result.ok).toBe(true)
        expect(mocks.files.replaceFileContent).toHaveBeenCalledWith(
            'soubor',
            expect.objectContaining({ filename: 'novy.jpg', mimeType: 'image/jpeg' }),
        )
        expect(await exists('aa/bb/stary/foto.jpg')).toBe(false)
    })

    it('když databáze selže, nový obsah z disku zmizí', async () => {
        mocks.files.getFileById.mockResolvedValue(current)
        mocks.files.replaceFileContent.mockRejectedValue(new Error('DB'))

        await expect(replaceFile('soubor', toFile(await jpeg(50, 50), 'novy.jpg'))).rejects.toThrow(
            'DB',
        )

        const [content] = mocks.files.replaceFileContent.mock.calls[0]?.slice(1) ?? []

        expect(await exists(`${content.hashPath}/novy.jpg`)).toBe(false)
    })

    it('neexistující soubor nenahradí', async () => {
        mocks.files.getFileById.mockResolvedValue(null)

        expect(await replaceFile('x', toFile(await jpeg(10, 10), 'a.jpg'))).toEqual({
            ok: false,
            error: 'Soubor neexistuje nebo byl smazán.',
        })
    })
})

describe('deleteStoredFile', () => {
    it('smaže z disku aktuální i dřívější obsah', async () => {
        await storage.originals.save('aa/bb/novy/a.jpg', Buffer.from('a'))
        await storage.cache.save('aa/bb/novy/a.100x.webp', Buffer.from('a'))
        await storage.originals.save('cc/dd/stary/a.jpg', Buffer.from('a'))
        mocks.files.deleteFile.mockImplementation(
            async (_id: string, removeContent: (hashPaths: string[]) => Promise<void>) =>
                removeContent(['aa/bb/novy', 'cc/dd/stary']),
        )

        await deleteStoredFile('soubor')

        expect(await exists('aa/bb/novy/a.jpg')).toBe(false)
        expect(
            await storage.cache.read('aa/bb/novy/a.100x.webp').then(
                () => true,
                () => false,
            ),
        ).toBe(false)
        expect(await exists('cc/dd/stary/a.jpg')).toBe(false)
    })
})
