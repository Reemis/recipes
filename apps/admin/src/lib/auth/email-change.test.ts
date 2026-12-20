import { beforeEach, describe, expect, it, vi } from 'vitest'

const USER = '01900000-0000-7000-8000-000000000001'

const mocks = vi.hoisted(() => ({
    users: { getEmailChange: vi.fn(), finishEmailChange: vi.fn() },
    sendEmail: vi.fn(),
}))

vi.mock('@repo/data-access', () => ({ users: mocks.users }))
vi.mock('@repo/email', () => ({ sendEmail: mocks.sendEmail, EmailChangedEmail: () => null }))

const { completeEmailChange, isEmailChangeCurrent, readEmailChangeToken } =
    await import('./email-change')

const REQUESTED_AT = new Date('2026-12-13T10:00:00Z')

/** Token ve tvaru JWT od better-auth (podpis tu nehraje roli, ověřuje ho better-auth). */
const jwt = (payload: object) =>
    ['{"alg":"HS256"}', JSON.stringify(payload)]
        .map(part => Buffer.from(part).toString('base64url'))
        .concat('podpis')
        .join('.')

const changeToken = (overrides: object = {}) =>
    jwt({
        userId: USER,
        email: 'stary@example.com',
        updateTo: 'novy@example.com',
        iat: REQUESTED_AT.getTime() / 1000,
        ...overrides,
    })

beforeEach(() => {
    vi.clearAllMocks()
    mocks.sendEmail.mockResolvedValue(undefined)
    mocks.users.getEmailChange.mockResolvedValue({
        email: 'stary@example.com',
        emailVerified: true,
        pendingEmail: 'novy@example.com',
        emailChangeRequestedAt: REQUESTED_AT,
    })
})

describe('readEmailChangeToken', () => {
    it('přečte token změny, jiný či nečitelný ignoruje', () => {
        expect(readEmailChangeToken(changeToken())).toMatchObject({
            userId: USER,
            updateTo: 'novy@example.com',
        })
        expect(readEmailChangeToken(jwt({ email: 'a@b.cz', userId: USER }))).toBeNull()
        expect(readEmailChangeToken('nesmysl')).toBeNull()
        expect(readEmailChangeToken(undefined)).toBeNull()
    })
})

describe('isEmailChangeCurrent', () => {
    const check = async (overrides: object = {}) => {
        const token = readEmailChangeToken(changeToken(overrides))

        return token ? isEmailChangeCurrent(token) : null
    }

    it('platí jen pro poslední žádost na uloženou adresu', async () => {
        expect(await check()).toBe(true)
        expect(await check({ iat: REQUESTED_AT.getTime() / 1000 + 60 })).toBe(true)
        expect(await check({ iat: REQUESTED_AT.getTime() / 1000 - 1 })).toBe(false)
        expect(await check({ updateTo: 'jiny@example.com' })).toBe(false)
        expect(await check({ email: 'jiny-puvodni@example.com' })).toBe(false)
    })

    it('zrušená změna (i změnou hesla) odkaz zneplatní', async () => {
        mocks.users.getEmailChange.mockResolvedValue({
            email: 'stary@example.com',
            emailVerified: true,
            pendingEmail: null,
            emailChangeRequestedAt: REQUESTED_AT,
        })

        expect(await check()).toBe(false)
    })
})

describe('completeEmailChange', () => {
    it('ponechá session z cookie, ostatní odhlásí a upozorní původní adresu', async () => {
        const request = new Request(
            `http://admin.test/api/auth/verify-email?token=${changeToken()}`,
            { headers: { cookie: 'better-auth.session_token=moje-session.podpis' } },
        )

        await completeEmailChange(request)

        expect(mocks.users.finishEmailChange).toHaveBeenCalledWith(USER, 'moje-session')
        expect(mocks.sendEmail).toHaveBeenCalledWith(
            'stary@example.com',
            'E-mail k účtu byl změněn',
            null,
        )
    })

    it('bez přihlášení odhlásí všechna zařízení', async () => {
        await completeEmailChange(
            new Request(`http://admin.test/api/auth/verify-email?token=${changeToken()}`),
        )

        expect(mocks.users.finishEmailChange).toHaveBeenCalledWith(USER, null)
    })
})
