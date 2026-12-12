import { beforeEach, describe, expect, it, vi } from 'vitest'

const ME = '01900000-0000-7000-8000-000000000001'

type TestSession = { user: { id: string; name: string; role: string } } | null

let session: TestSession = null

const mocks = vi.hoisted(() => ({
    updateUser: vi.fn(),
}))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/auth/session', () => ({ getServerSession: async () => session }))
vi.mock('@repo/data-access', () => ({ users: { updateUser: mocks.updateUser } }))

const { updateProfileAction } = await import('./actions')

beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    session = { user: { id: ME, name: 'Správce', role: 'ADMIN' } }
})

describe('updateProfileAction', () => {
    it('změní jméno přihlášeného uživatele', async () => {
        const result = await updateProfileAction({ name: 'Nové jméno' })

        expect(result.serverError).toBeUndefined()
        expect(mocks.updateUser).toHaveBeenCalledWith(ME, { name: 'Nové jméno' })
    })

    it('bez přihlášení nic nezmění', async () => {
        session = null

        const result = await updateProfileAction({ name: 'Nové jméno' })

        expect(result.serverError).toBe('Musíte být přihlášeni')
        expect(mocks.updateUser).not.toHaveBeenCalled()
    })
})
