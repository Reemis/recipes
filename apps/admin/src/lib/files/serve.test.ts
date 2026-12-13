import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import sharp from 'sharp'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    storageDir: '',
    files: {
        getFileById: vi.fn(),
        getFileByHashPath: vi.fn(),
        getFileByPreviousHashPath: vi.fn(),
    },
}))

mocks.storageDir = await mkdtemp(path.join(tmpdir(), 'recipes-files-'))

vi.mock('@/env', () => ({ env: { FILES_STORAGE_DIR: mocks.storageDir } }))
vi.mock('@repo/data-access', () => ({ files: mocks.files }))

const { serveFile } = await import('./serve')
const { storage } = await import('./upload')

const HASH_PATH = '1a/2b/1a2b3c4d-0000-4000-8000-000000000000'

const file = {
    id: 'soubor',
    hash: 'abc123',
    hashPath: HASH_PATH,
    filename: 'Foto z mobilu.jpg',
    mimeType: 'image/jpeg',
    size: 0,
    width: 400,
    height: 200,
    context: 'avatar',
}

const request = (headers: Record<string, string> = {}) =>
    new Request('http://admin.test/api/files', { headers })

const get = (filename: string, headers: Record<string, string> = {}, hashPath = HASH_PATH) =>
    serveFile(request(headers), [...hashPath.split('/'), filename])

beforeEach(async () => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await rm(mocks.storageDir, { recursive: true, force: true })

    const original = await sharp({
        create: { width: 400, height: 200, channels: 3, background: '#c00' },
    })
        .jpeg()
        .toBuffer()

    await storage.originals.save(`${HASH_PATH}/${file.filename}`, original)
    file.size = original.length
    mocks.files.getFileByHashPath.mockResolvedValue(file)
    mocks.files.getFileById.mockResolvedValue(file)
})

afterAll(() => rm(mocks.storageDir, { recursive: true, force: true }))

describe('originál', () => {
    it('s ETag, typem a cache navždy', async () => {
        const response = await get(file.filename)

        expect(response.status).toBe(200)
        expect(response.headers.get('content-type')).toBe('image/jpeg')
        expect(response.headers.get('etag')).toBe('"abc123"')
        expect(response.headers.get('cache-control')).toContain('immutable')
        expect(response.headers.get('x-content-type-options')).toBe('nosniff')
        expect(Buffer.from(await response.arrayBuffer()).length).toBe(file.size)
    })

    it('shodný ETag vrátí 304, rozsah 206', async () => {
        expect((await get(file.filename, { 'if-none-match': '"abc123"' })).status).toBe(304)

        const partial = await get(file.filename, { range: 'bytes=0-9' })

        expect(partial.status).toBe(206)
        expect(partial.headers.get('content-range')).toBe(`bytes 0-9/${file.size}`)
        expect((await partial.arrayBuffer()).byteLength).toBe(10)
    })

    it('chybějící originál obrázku nahradí zástupným obrázkem s krátkou cache', async () => {
        await storage.originals.removeDirectory(HASH_PATH)

        const response = await get(file.filename)

        expect(response.status).toBe(200)
        expect(response.headers.get('cache-control')).toBe('public, max-age=60')
    })
})

describe('varianta', () => {
    it('vznikne při prvním požadavku a uloží se do cache pod název z databáze', async () => {
        const response = await get('jakykoliv-nazev.160x160.cover.webp')

        expect(response.status).toBe(200)
        expect(response.headers.get('content-type')).toBe('image/webp')

        const output = Buffer.from(await response.arrayBuffer())

        expect(await sharp(output).metadata()).toMatchObject({ width: 160, height: 160 })
        expect(await storage.cache.exists(`${HASH_PATH}/Foto z mobilu.160x160.cover.webp`)).toBe(
            true,
        )
    })

    it('nahrazený soubor během generování variantu do cache neuloží', async () => {
        mocks.files.getFileById.mockResolvedValue({ ...file, hashPath: 'jiny/obsah/x' })

        expect((await get('foto.100x.webp')).status).toBe(200)
        expect(await storage.cache.exists(`${HASH_PATH}/Foto z mobilu.100x.webp`)).toBe(false)
    })

    it('neplatné parametry jsou 400', async () => {
        expect((await get('foto.5000x.webp')).status).toBe(400)
        expect((await get('foto.crop_0_0_0_50.webp')).status).toBe(400)
    })
})

describe('adresa', () => {
    it('stará adresa po nahrazení přesměruje i s variantou', async () => {
        mocks.files.getFileByHashPath.mockResolvedValue(null)
        mocks.files.getFileByPreviousHashPath.mockResolvedValue({ ...file, hashPath: 'aa/bb/nove' })

        const response = await get('foto.160x.webp', {}, 'cc/dd/stare')

        expect(response.status).toBe(307)
        expect(response.headers.get('location')).toBe('/api/files/aa/bb/nove/foto.160x.webp')
    })

    it('neznámý soubor, špatný počet segmentů a lomítko v názvu jsou 404', async () => {
        mocks.files.getFileByHashPath.mockResolvedValue(null)
        mocks.files.getFileByPreviousHashPath.mockResolvedValue(null)

        expect((await get('foto.jpg')).status).toBe(404)
        expect((await serveFile(request(), ['1a', 'foto.jpg'])).status).toBe(404)
        expect((await serveFile(request(), ['1a', '2b', 'x', '../../tajne'])).status).toBe(404)
    })
})
