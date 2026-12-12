import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    users: { getUserByEmail: vi.fn(), updateUser: vi.fn() },
    invitations: { getValidInvitationByToken: vi.fn(), deleteInvitationsByEmail: vi.fn() },
    signUpEmail: vi.fn(),
}))

vi.mock('@/lib/auth/config', () => ({ auth: { api: { signUpEmail: mocks.signUpEmail } } }))
vi.mock('@repo/data-access', () => ({ users: mocks.users, invitations: mocks.invitations }))

const { activateAccountAction } = await import('./actions')

const invitation = { id: 'pozvanka', email: 'nova@example.com', role: 'SUPERADMIN' }

beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.users.getUserByEmail.mockResolvedValue(null)
})

describe('activateAccountAction', () => {
    const input = {
        token: 'abc',
        name: 'Nová',
        password: 'tajneheslo123',
        confirmPassword: 'tajneheslo123',
    }

    it('založí účet s rolí z pozvánky a pozvánky smaže', async () => {
        mocks.invitations.getValidInvitationByToken.mockResolvedValue({
            ...invitation,
            role: 'SUPERADMIN',
        })
        mocks.signUpEmail.mockResolvedValue({ user: { id: 'novy-id' } })

        const result = await activateAccountAction(input)

        expect(result.serverError).toBeUndefined()
        expect(mocks.users.updateUser).toHaveBeenCalledWith('novy-id', { role: 'SUPERADMIN' })
        expect(mocks.invitations.deleteInvitationsByEmail).toHaveBeenCalledWith('nova@example.com')
    })

    it('neplatný nebo použitý token odmítne', async () => {
        mocks.invitations.getValidInvitationByToken.mockResolvedValue(null)

        const result = await activateAccountAction(input)

        expect(result.serverError).toBe('Pozvánka neexistuje nebo vypršela')
        expect(mocks.signUpEmail).not.toHaveBeenCalled()
    })
})
