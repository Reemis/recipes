import { beforeEach, describe, expect, it, vi } from 'vitest'

import type * as AvatarModule from '@/features/profile/avatar'

const ME = '01900000-0000-7000-8000-000000000001'
const CROP = { x: 0, y: 0, width: 100, height: 100 }

let session: { user: { id: string } } | null = null

const mocks = vi.hoisted(() => ({ saveAvatar: vi.fn(), removeAvatar: vi.fn() }))

vi.mock('@/env', () => ({ env: {} }))
vi.mock('@repo/data-access', () => ({ users: {}, files: {} }))
vi.mock('@/lib/auth/session', () => ({ getServerSession: async () => session }))
vi.mock('@/features/profile/avatar', async importOriginal => ({
    ...(await importOriginal<typeof AvatarModule>()),
    saveAvatar: mocks.saveAvatar,
    removeAvatar: mocks.removeAvatar,
}))

const { DELETE, POST } = await import('./route')

const post = (fields: Record<string, string | File>, length = '1000') => {
    const body = new FormData()

    for (const [name, value] of Object.entries(fields)) {
        body.append(name, value)
    }

    return POST(
        new Request('http://admin.test/api/profile/avatar', {
            method: 'POST',
            body,
            headers: { 'content-length': length },
        }),
    )
}

beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    session = { user: { id: ME } }
    mocks.saveAvatar.mockResolvedValue({ ok: true, image: '/api/files/x' })
})

describe('POST /api/profile/avatar', () => {
    it('bez přihlášení 401', async () => {
        session = null

        expect((await post({ crop: JSON.stringify(CROP) })).status).toBe(401)
        expect(mocks.saveAvatar).not.toHaveBeenCalled()
    })

    it('tělo nad limit nebo bez délky odmítne dřív, než ho načte', async () => {
        expect((await post({ crop: JSON.stringify(CROP) }, String(20 * 1024 * 1024))).status).toBe(
            413,
        )
        expect((await post({ crop: JSON.stringify(CROP) }, '')).status).toBe(413)
        expect(mocks.saveAvatar).not.toHaveBeenCalled()
    })

    it('neplatný výřez 400', async () => {
        expect((await post({ crop: 'x' })).status).toBe(400)
        expect((await post({})).status).toBe(400)
    })

    it('předá soubor a výřez přihlášeného uživatele', async () => {
        const file = new File(['obsah'], 'foto.jpg')
        const response = await post({ crop: JSON.stringify(CROP), file })

        expect(response.status).toBe(200)
        expect(await response.json()).toEqual({ image: '/api/files/x' })
        expect(mocks.saveAvatar).toHaveBeenCalledWith(ME, expect.any(File), CROP)
    })

    it('chyba uložení jde ven jen jako obecná hláška', async () => {
        mocks.saveAvatar.mockRejectedValue(new Error('tajný detail z DB'))

        const response = await post({ crop: JSON.stringify(CROP) })

        expect(response.status).toBe(500)
        expect(JSON.stringify(await response.json())).not.toContain('tajný')
    })
})

describe('DELETE /api/profile/avatar', () => {
    it('bez přihlášení 401, jinak odebere avatar přihlášeného', async () => {
        session = null
        expect((await DELETE()).status).toBe(401)

        session = { user: { id: ME } }
        expect((await DELETE()).status).toBe(200)
        expect(mocks.removeAvatar).toHaveBeenCalledWith(ME)
    })
})
