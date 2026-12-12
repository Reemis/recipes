import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    users: { getUserByEmail: vi.fn() },
    invitations: { getValidInvitationByToken: vi.fn(), completeInvitation: vi.fn() },
    signUpEmail: vi.fn(),
}))

vi.mock('@/lib/auth/config', () => ({ auth: { api: { signUpEmail: mocks.signUpEmail } } }))
vi.mock('@repo/data-access', () => ({ users: mocks.users, invitations: mocks.invitations }))

const { activateAccountAction } = await import('./actions')

const invitation = { id: 'pozvanka', email: 'nova@example.com', role: 'SUPERADMIN' }

const input = {
    token: 'abc',
    name: 'Nová',
    password: 'tajneheslo123',
    confirmPassword: 'tajneheslo123',
}

beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.invitations.getValidInvitationByToken.mockResolvedValue(invitation)
    mocks.signUpEmail.mockResolvedValue({ user: { id: 'novy-id' } })
    // Před registrací účet neexistuje, po ní ano.
    mocks.users.getUserByEmail.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'novy-id' })
})

describe('activateAccountAction', () => {
    it('založí účet s e-mailem a rolí z pozvánky a pozvánku uzavře', async () => {
        const result = await activateAccountAction(input)

        expect(result.serverError).toBeUndefined()
        expect(mocks.signUpEmail).toHaveBeenCalledWith({
            body: { email: 'nova@example.com', password: 'tajneheslo123', name: 'Nová' },
        })
        expect(mocks.invitations.completeInvitation).toHaveBeenCalledWith({
            userId: 'novy-id',
            email: 'nova@example.com',
            role: 'SUPERADMIN',
        })
    })

    it('neplatný nebo použitý token odmítne', async () => {
        mocks.invitations.getValidInvitationByToken.mockResolvedValue(null)

        const result = await activateAccountAction(input)

        expect(result.serverError).toBe('Pozvánka neexistuje nebo vypršela')
        expect(mocks.signUpEmail).not.toHaveBeenCalled()
    })

    it('existující účet odmítne bez registrace', async () => {
        mocks.users.getUserByEmail.mockReset().mockResolvedValue({ id: 'stary-id' })

        const result = await activateAccountAction(input)

        expect(result.serverError).toBe('Účet s tímto e-mailem už existuje')
        expect(mocks.signUpEmail).not.toHaveBeenCalled()
    })

    it('souběžnou aktivaci (vymyšlený uživatel od better-auth) nepovažuje za úspěch', async () => {
        mocks.users.getUserByEmail
            .mockReset()
            .mockResolvedValueOnce(null)
            .mockResolvedValueOnce({ id: 'jiny-id' })

        const result = await activateAccountAction(input)

        expect(result.serverError).toBe('Účet s tímto e-mailem už existuje')
        expect(mocks.invitations.completeInvitation).not.toHaveBeenCalled()
    })
})
