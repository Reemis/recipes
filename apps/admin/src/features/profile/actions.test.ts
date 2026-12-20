import { beforeEach, describe, expect, it, vi } from 'vitest'

const ME = '01900000-0000-7000-8000-000000000001'

type TestSession = { user: { id: string; name: string; role: string } } | null

let session: TestSession = null

const mocks = vi.hoisted(() => ({
    users: {
        updateUser: vi.fn(),
        getEmailChange: vi.fn(),
        startEmailChange: vi.fn(),
        cancelEmailChange: vi.fn(),
    },
    invitations: { hasActiveInvitation: vi.fn() },
    rateLimits: { hitRateLimit: vi.fn() },
    api: { verifyPassword: vi.fn(), changeEmail: vi.fn() },
}))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('@/lib/auth/session', () => ({ getServerSession: async () => session }))
vi.mock('@/lib/auth/config', () => ({ auth: { api: mocks.api } }))
vi.mock('@repo/data-access', () => ({
    users: mocks.users,
    invitations: mocks.invitations,
    rateLimits: mocks.rateLimits,
}))

const {
    cancelEmailChangeAction,
    requestEmailChangeAction,
    updateProfileAction,
    verifyPasswordAction,
} = await import('./actions')

const CHANGE = { newEmail: ' Novy@Example.com ', password: 'tajne-heslo' }

beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    session = { user: { id: ME, name: 'Správce', role: 'ADMIN' } }
    mocks.rateLimits.hitRateLimit.mockResolvedValue(false)
    mocks.api.verifyPassword.mockResolvedValue({ status: true })
    mocks.api.changeEmail.mockResolvedValue({ status: true })
    mocks.invitations.hasActiveInvitation.mockResolvedValue(false)
    mocks.users.getEmailChange.mockResolvedValue({
        email: 'stary@example.com',
        emailVerified: true,
        pendingEmail: null,
        emailChangeRequestedAt: null,
    })
})

describe('updateProfileAction', () => {
    it('změní jméno přihlášeného uživatele', async () => {
        const result = await updateProfileAction({ name: 'Nové jméno' })

        expect(result.serverError).toBeUndefined()
        expect(mocks.users.updateUser).toHaveBeenCalledWith(ME, { name: 'Nové jméno' })
    })

    it('bez přihlášení nic nezmění', async () => {
        session = null

        const result = await updateProfileAction({ name: 'Nové jméno' })

        expect(result.serverError).toBe('Musíte být přihlášeni')
        expect(mocks.users.updateUser).not.toHaveBeenCalled()
    })
})

describe('verifyPasswordAction', () => {
    const INPUT = { currentPassword: 'tajne-heslo' }

    it('správné heslo projde, špatné vrátí chybu', async () => {
        expect((await verifyPasswordAction(INPUT)).serverError).toBeUndefined()

        mocks.api.verifyPassword.mockRejectedValue(new Error('INVALID_PASSWORD'))
        expect((await verifyPasswordAction(INPUT)).serverError).toBe('Současné heslo není správné')
    })

    it('nad limitem ani bez přihlášení heslo vůbec nezkouší', async () => {
        mocks.rateLimits.hitRateLimit.mockResolvedValue(true)
        expect((await verifyPasswordAction(INPUT)).serverError).toBe(
            'Příliš mnoho pokusů. Zkuste to prosím za minutu.',
        )
        expect(mocks.rateLimits.hitRateLimit).toHaveBeenCalledWith(
            `verify-password:${ME}`,
            5,
            60 * 1000,
        )

        session = null
        expect((await verifyPasswordAction(INPUT)).serverError).toBe('Musíte být přihlášeni')
        expect(mocks.api.verifyPassword).not.toHaveBeenCalled()
    })
})

describe('requestEmailChangeAction', () => {
    it('ověří heslo, uloží žádost a teprve pak pošle potvrzení na současnou adresu', async () => {
        const result = await requestEmailChangeAction(CHANGE)

        expect(result.data).toEqual({ currentEmail: 'stary@example.com' })
        expect(mocks.api.verifyPassword).toHaveBeenCalledWith(
            expect.objectContaining({ body: { password: 'tajne-heslo' } }),
        )
        expect(mocks.users.startEmailChange).toHaveBeenCalledWith(ME, 'novy@example.com')
        expect(mocks.api.changeEmail).toHaveBeenCalledWith(
            expect.objectContaining({
                body: {
                    newEmail: 'novy@example.com',
                    callbackURL: '/profile?emailChange=confirmed',
                },
            }),
        )
        expect(mocks.users.startEmailChange.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.api.changeEmail.mock.invocationCallOrder[0] ?? 0,
        )
    })

    it('se špatným heslem nic neprozradí ani nezahájí', async () => {
        mocks.api.verifyPassword.mockRejectedValue(new Error('INVALID_PASSWORD'))

        const result = await requestEmailChangeAction(CHANGE)

        expect(result.serverError).toBe('Heslo není správné')
        expect(mocks.users.getEmailChange).not.toHaveBeenCalled()
        expect(mocks.invitations.hasActiveInvitation).not.toHaveBeenCalled()
        expect(mocks.users.startEmailChange).not.toHaveBeenCalled()
        expect(mocks.api.changeEmail).not.toHaveBeenCalled()
    })

    it('nad limitem pokusů heslo vůbec nezkouší', async () => {
        mocks.rateLimits.hitRateLimit.mockResolvedValue(true)

        const result = await requestEmailChangeAction(CHANGE)

        expect(result.serverError).toBe('Příliš mnoho pokusů. Zkuste to prosím za hodinu.')
        expect(mocks.rateLimits.hitRateLimit).toHaveBeenCalledWith(
            `email-change:${ME}`,
            5,
            60 * 60 * 1000,
        )
        expect(mocks.api.verifyPassword).not.toHaveBeenCalled()
    })

    it('odmítne stejný e-mail, e-mail s pozvánkou i neověřenou současnou adresu', async () => {
        expect(
            (await requestEmailChangeAction({ ...CHANGE, newEmail: 'STARY@example.com' }))
                .serverError,
        ).toBe('Nový e-mail je stejný jako současný')

        mocks.invitations.hasActiveInvitation.mockResolvedValue(true)
        expect((await requestEmailChangeAction(CHANGE)).serverError).toBe(
            'Na tento e-mail čeká pozvánka do administrace',
        )

        mocks.users.getEmailChange.mockResolvedValue({
            email: 'stary@example.com',
            emailVerified: false,
        })
        expect((await requestEmailChangeAction(CHANGE)).serverError).toBe(
            'E-mail nejde změnit, kontaktujte prosím správce',
        )

        expect(mocks.api.changeEmail).not.toHaveBeenCalled()
    })

    it('neplatný e-mail neprojde validací', async () => {
        const result = await requestEmailChangeAction({ ...CHANGE, newEmail: 'neni-email' })

        expect(result.validationErrors).toBeDefined()
        expect(mocks.api.verifyPassword).not.toHaveBeenCalled()
    })
})

describe('cancelEmailChangeAction', () => {
    it('zruší rozpracovanou změnu přihlášeného uživatele', async () => {
        await cancelEmailChangeAction()

        expect(mocks.users.cancelEmailChange).toHaveBeenCalledWith(ME)
    })
})
