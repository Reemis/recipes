import { APIError } from 'better-auth/api'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const ME = '01900000-0000-7000-8000-000000000001'

type TestSession = { user: { id: string; name: string; role: string } } | null

let session: TestSession = null

const mocks = vi.hoisted(() => ({
    updateUser: vi.fn(),
    changePassword: vi.fn(),
}))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('@/lib/auth/session', () => ({ getServerSession: async () => session }))
vi.mock('@/lib/auth/config', () => ({ auth: { api: { changePassword: mocks.changePassword } } }))
vi.mock('@repo/data-access', () => ({ users: { updateUser: mocks.updateUser } }))

const { changePasswordAction, updateProfileAction } = await import('./actions')

const passwords = {
    currentPassword: 'stareheslo123',
    newPassword: 'noveheslo1234',
    confirmPassword: 'noveheslo1234',
}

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

describe('changePasswordAction', () => {
    it('změní heslo a odhlásí ostatní zařízení', async () => {
        const result = await changePasswordAction(passwords)

        expect(result.serverError).toBeUndefined()
        expect(mocks.changePassword).toHaveBeenCalledWith(
            expect.objectContaining({
                body: expect.objectContaining({ revokeOtherSessions: true }),
            }),
        )
    })

    it('špatné současné heslo ohlásí srozumitelně', async () => {
        mocks.changePassword.mockRejectedValue(
            new APIError('BAD_REQUEST', { code: 'INVALID_PASSWORD', message: 'Invalid password' }),
        )

        const result = await changePasswordAction(passwords)

        expect(result.serverError).toBe('Současné heslo není správné')
    })
})
