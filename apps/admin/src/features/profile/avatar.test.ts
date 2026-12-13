import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import sharp from 'sharp'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

const ME = '01900000-0000-7000-8000-000000000001'
const CROP = { x: 10, y: 0, width: 80, height: 100 }

const mocks = vi.hoisted(() => ({
    storageDir: '',
    users: {
        replaceUserAvatar: vi.fn(),
        updateUserAvatarCrop: vi.fn(),
        removeUserAvatar: vi.fn(),
    },
    files: { deleteFile: vi.fn() },
}))

mocks.storageDir = await mkdtemp(path.join(tmpdir(), 'recipes-avatar-'))

vi.mock('@/env', () => ({ env: { FILES_STORAGE_DIR: mocks.storageDir } }))
vi.mock('@repo/data-access', () => ({ users: mocks.users, files: mocks.files }))

const { cropFieldSchema, removeAvatar, saveAvatar } = await import('./avatar')

const photo = async () =>
    new File(
        [
            new Uint8Array(
                await sharp({
                    create: { width: 300, height: 200, channels: 3, background: '#09c' },
                })
                    .jpeg()
                    .toBuffer(),
            ),
        ],
        'portret.jpg',
    )

const storedOriginals = async () =>
    readdir(path.join(mocks.storageDir, 'originals'), { recursive: true }).catch(() => [])

beforeEach(async () => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await rm(mocks.storageDir, { recursive: true, force: true })
    mocks.files.deleteFile.mockResolvedValue(undefined)
})

afterAll(() => rm(mocks.storageDir, { recursive: true, force: true }))

describe('cropFieldSchema', () => {
    it('přijme výřez v celých procentech, odmítne nesmysl', () => {
        expect(cropFieldSchema.safeParse(JSON.stringify(CROP)).data).toEqual(CROP)
        expect(cropFieldSchema.safeParse('{').success).toBe(false)
        expect(cropFieldSchema.safeParse(JSON.stringify({ ...CROP, width: 0 })).success).toBe(false)
        expect(cropFieldSchema.safeParse(JSON.stringify({ ...CROP, x: 1.5 })).success).toBe(false)
        expect(cropFieldSchema.safeParse(undefined).success).toBe(false)
    })
})

describe('saveAvatar', () => {
    it('nová fotka: soubor i avatar v jedné transakci, starý soubor se smaže', async () => {
        mocks.users.replaceUserAvatar.mockResolvedValue('stary-soubor')

        const result = await saveAvatar(ME, await photo(), CROP)

        expect(result).toEqual({
            ok: true,
            image: expect.stringMatching(/\/portret\.256x256\.crop_10_0_80_100\.cover\.webp$/),
        })
        expect(mocks.users.replaceUserAvatar).toHaveBeenCalledWith(ME, {
            file: expect.objectContaining({
                filename: 'portret.jpg',
                context: 'avatar',
                uploadedById: ME,
            }),
            crop: CROP,
            image: result.ok ? result.image : '',
        })
        expect(mocks.files.deleteFile).toHaveBeenCalledWith('stary-soubor', expect.any(Function))
    })

    it('když databáze selže, nahraný obsah z disku zmizí', async () => {
        mocks.users.replaceUserAvatar.mockRejectedValue(new Error('DB'))

        await expect(saveAvatar(ME, await photo(), CROP)).rejects.toThrow('DB')
        expect((await storedOriginals()).filter(entry => entry.endsWith('.jpg'))).toEqual([])
    })

    it('neúspěšné smazání starého souboru uložení neshodí', async () => {
        mocks.users.replaceUserAvatar.mockResolvedValue('pouzivany')
        mocks.files.deleteFile.mockRejectedValue(new Error('restrict'))

        expect((await saveAvatar(ME, await photo(), CROP)).ok).toBe(true)
    })

    it('neplatný soubor odmítne a nic nezapíše', async () => {
        const result = await saveAvatar(ME, new File(['ahoj'], 'foto.jpg'), CROP)

        expect(result).toEqual({ ok: false, error: 'Typ souboru se nepodařilo rozpoznat.' })
        expect(mocks.users.replaceUserAvatar).not.toHaveBeenCalled()
    })

    it('jen výřez: adresa se skládá ze souboru načteného pod zámkem', async () => {
        mocks.users.updateUserAvatarCrop.mockImplementation(
            async (_id: string, _crop: unknown, toImage: (file: object) => string) =>
                toImage({ hashPath: 'aa/bb/soubor', filename: 'foto.png' }),
        )

        expect(await saveAvatar(ME, null, CROP)).toEqual({
            ok: true,
            image: '/api/files/aa/bb/soubor/foto.256x256.crop_10_0_80_100.cover.webp',
        })
    })

    it('jen výřez bez nahrané fotky je chyba', async () => {
        mocks.users.updateUserAvatarCrop.mockResolvedValue(null)

        expect(await saveAvatar(ME, null, CROP)).toEqual({
            ok: false,
            error: 'Nejdřív nahrajte fotku.',
        })
    })
})

describe('removeAvatar', () => {
    it('odebere avatar a smaže jeho soubor', async () => {
        mocks.users.removeUserAvatar.mockResolvedValue('soubor')

        await removeAvatar(ME)

        expect(mocks.files.deleteFile).toHaveBeenCalledWith('soubor', expect.any(Function))
    })

    it('bez avataru nic nemaže', async () => {
        mocks.users.removeUserAvatar.mockResolvedValue(null)

        await removeAvatar(ME)

        expect(mocks.files.deleteFile).not.toHaveBeenCalled()
    })
})
