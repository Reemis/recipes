import { beforeEach, describe, expect, it, vi } from 'vitest'

const ME = '01900000-0000-7000-8000-000000000001'
const OTHER = '01900000-0000-7000-8000-000000000002'
const INVITATION = '01900000-0000-7000-8000-000000000003'

const mocks = vi.hoisted(() => ({
    loggedIn: true,
    session: { user: { id: '', name: 'Správce', role: 'SUPERADMIN' } },
    users: {
        getUserById: vi.fn(),
        getUserByEmail: vi.fn(),
        updateUser: vi.fn(),
        deactivateUser: vi.fn(),
        reactivateUser: vi.fn(),
        deletePasswordResetTokens: vi.fn(),
    },
    invitations: {
        createInvitation: vi.fn(),
        deleteInvitation: vi.fn(),
        getInvitationById: vi.fn(),
        hasActiveInvitation: vi.fn(),
        renewInvitation: vi.fn(),
        updateInvitationRole: vi.fn(),
    },
    sendEmail: vi.fn(),
    createVerificationValue: vi.fn(),
}))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/env', () => ({ env: { NEXT_PUBLIC_ADMIN_URL: 'http://admin.test' } }))
vi.mock('@/lib/auth/session', () => ({
    getServerSession: async () => (mocks.loggedIn ? mocks.session : null),
}))
vi.mock('@/lib/auth/config', () => ({
    auth: {
        $context: Promise.resolve({
            internalAdapter: { createVerificationValue: mocks.createVerificationValue },
        }),
    },
}))
vi.mock('@repo/data-access', () => ({ users: mocks.users, invitations: mocks.invitations }))
vi.mock('@repo/email', () => ({ InvitationEmail: vi.fn(), sendEmail: mocks.sendEmail }))

const {
    createInvitationAction,
    createInvitationLinkAction,
    deleteInvitationAction,
    createPasswordResetLinkAction,
    deactivateUserAction,
    reactivateUserAction,
    resendInvitationAction,
    updateInvitationRoleAction,
    updateUserAction,
} = await import('./actions')

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

/** Platnost pozvánky odeslané před `minutesAgo` minutami (platí 7 dní od odeslání). */
const sentMinutesAgo = (minutesAgo: number) => new Date(Date.now() + WEEK_MS - minutesAgo * 60_000)

const invitation = {
    id: INVITATION,
    email: 'nova@example.com',
    role: 'ADMIN',
    expiresAt: sentMinutesAgo(5),
}

const activeUser = (id: string, role = 'ADMIN') => ({
    id,
    name: 'Jana',
    email: 'jana@example.com',
    role,
    deletedAt: null,
})

beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.loggedIn = true
    mocks.session.user = { id: ME, name: 'Správce', role: 'SUPERADMIN' }
    mocks.sendEmail.mockResolvedValue(undefined)
    mocks.users.getUserByEmail.mockResolvedValue(null)
    mocks.invitations.getInvitationById.mockResolvedValue(invitation)
    mocks.users.updateUser.mockResolvedValue('ok')
    mocks.users.deactivateUser.mockResolvedValue('ok')
    mocks.users.reactivateUser.mockResolvedValue('ok')
    mocks.invitations.deleteInvitation.mockResolvedValue(true)
})

describe('oprávnění', () => {
    it('Admin uživatele neupraví ani nedeaktivuje', async () => {
        mocks.session.user.role = 'ADMIN'

        const updated = await updateUserAction({ userId: OTHER, name: 'Jana', role: 'ADMIN' })
        const deactivated = await deactivateUserAction({ userId: OTHER })
        const reactivated = await reactivateUserAction({ userId: OTHER })

        expect(updated.serverError).toBe('Nedostatečná oprávnění')
        expect(deactivated.serverError).toBe('Nedostatečná oprávnění')
        expect(reactivated.serverError).toBe('Nedostatečná oprávnění')
        expect(mocks.users.updateUser).not.toHaveBeenCalled()
        expect(mocks.users.deactivateUser).not.toHaveBeenCalled()
    })

    it('Admin nevytvoří odkazy ani nezmění pozvánky', async () => {
        mocks.session.user.role = 'ADMIN'

        const results = await Promise.all([
            createPasswordResetLinkAction({ userId: OTHER }),
            resendInvitationAction({ invitationId: INVITATION }),
            createInvitationLinkAction({ invitationId: INVITATION }),
            deleteInvitationAction({ invitationId: INVITATION }),
        ])

        expect(results.map(result => result.serverError)).toEqual(
            Array(4).fill('Nedostatečná oprávnění'),
        )
        expect(mocks.createVerificationValue).not.toHaveBeenCalled()
        expect(mocks.invitations.renewInvitation).not.toHaveBeenCalled()
        expect(mocks.invitations.deleteInvitation).not.toHaveBeenCalled()
    })

    it('bez přihlášení nic neudělá', async () => {
        mocks.loggedIn = false

        const result = await deactivateUserAction({ userId: OTHER })

        expect(result.serverError).toBe('Musíte být přihlášeni')
        expect(mocks.users.deactivateUser).not.toHaveBeenCalled()
    })

    it('neočekávanou chybu neukáže, jen obecnou hlášku', async () => {
        mocks.users.reactivateUser.mockRejectedValue(new Error('Failed query: select … params: x'))

        const result = await reactivateUserAction({ userId: OTHER })

        expect(result.serverError).toBe('Nastala neočekávaná chyba, zkuste to prosím znovu')
    })
})

describe('updateUserAction', () => {
    it('změní cizí jméno i roli', async () => {
        mocks.users.getUserById.mockResolvedValue(activeUser(OTHER))

        const result = await updateUserAction({ userId: OTHER, name: 'Jana', role: 'SUPERADMIN' })

        expect(result.serverError).toBeUndefined()
        expect(mocks.users.updateUser).toHaveBeenCalledWith(OTHER, {
            name: 'Jana',
            role: 'SUPERADMIN',
        })
    })

    it('vlastní roli nezmění', async () => {
        mocks.users.getUserById.mockResolvedValue(activeUser(ME, 'SUPERADMIN'))

        const result = await updateUserAction({ userId: ME, name: 'Já', role: 'ADMIN' })

        expect(result.serverError).toBe('Vlastní roli nelze změnit')
        expect(mocks.users.updateUser).not.toHaveBeenCalled()
    })

    it('vlastní jméno změní', async () => {
        mocks.users.getUserById.mockResolvedValue(activeUser(ME, 'SUPERADMIN'))

        const result = await updateUserAction({ userId: ME, name: 'Já', role: 'SUPERADMIN' })

        expect(result.serverError).toBeUndefined()
        expect(mocks.users.updateUser).toHaveBeenCalled()
    })

    it('neexistujícího uživatele odmítne', async () => {
        mocks.users.getUserById.mockResolvedValue(null)

        const result = await updateUserAction({ userId: OTHER, name: 'Jana', role: 'ADMIN' })

        expect(result.serverError).toBe('Uživatel neexistuje')
        expect(mocks.users.updateUser).not.toHaveBeenCalled()
    })

    it('neodebere roli poslednímu Superadminovi', async () => {
        mocks.users.getUserById.mockResolvedValue(activeUser(OTHER, 'SUPERADMIN'))
        mocks.users.updateUser.mockResolvedValue('last-superadmin')

        const result = await updateUserAction({ userId: OTHER, name: 'Jana', role: 'ADMIN' })

        expect(result.serverError).toBe('Musí zůstat alespoň jeden aktivní Superadmin')
    })
})

describe('deactivateUserAction', () => {
    it('deaktivuje jiného uživatele', async () => {
        const result = await deactivateUserAction({ userId: OTHER })

        expect(result.serverError).toBeUndefined()
        expect(mocks.users.deactivateUser).toHaveBeenCalledWith(OTHER)
    })

    it('sebe nedeaktivuje', async () => {
        const result = await deactivateUserAction({ userId: ME })

        expect(result.serverError).toBe('Vlastní účet nelze deaktivovat')
        expect(mocks.users.deactivateUser).not.toHaveBeenCalled()
    })

    it('nedeaktivuje posledního Superadmina', async () => {
        mocks.users.deactivateUser.mockResolvedValue('last-superadmin')

        const result = await deactivateUserAction({ userId: OTHER })

        expect(result.serverError).toBe('Musí zůstat alespoň jeden aktivní Superadmin')
    })
})

describe('reactivateUserAction', () => {
    it('znovu aktivuje uživatele', async () => {
        const result = await reactivateUserAction({ userId: OTHER })

        expect(result.serverError).toBeUndefined()
        expect(mocks.users.reactivateUser).toHaveBeenCalledWith(OTHER)
    })

    it('neexistujícího uživatele ohlásí', async () => {
        mocks.users.reactivateUser.mockResolvedValue('not-found')

        const result = await reactivateUserAction({ userId: OTHER })

        expect(result.serverError).toBe('Uživatel neexistuje')
    })
})

describe('createPasswordResetLinkAction', () => {
    it('vytvoří jednorázový token ve formátu better-auth a vrátí odkaz', async () => {
        mocks.users.getUserById.mockResolvedValue(activeUser(OTHER))

        const result = await createPasswordResetLinkAction({ userId: OTHER })
        const [{ identifier, value }] = mocks.createVerificationValue.mock.calls[0]
        const token = identifier.replace('reset-password:', '')

        expect(identifier).toMatch(/^reset-password:[0-9a-f]{64}$/)
        expect(value).toBe(OTHER)
        expect(mocks.users.deletePasswordResetTokens).toHaveBeenCalledWith(OTHER)
        expect(result.data?.url).toBe(`http://admin.test/reset-password?token=${token}`)
    })

    it('pro sebe odkaz nevytvoří', async () => {
        const result = await createPasswordResetLinkAction({ userId: ME })

        expect(result.serverError).toBe('Vlastní heslo změňte v profilu')
        expect(mocks.createVerificationValue).not.toHaveBeenCalled()
    })

    it('pro deaktivovaného uživatele odkaz nevytvoří', async () => {
        mocks.users.getUserById.mockResolvedValue({ ...activeUser(OTHER), deletedAt: new Date() })

        const result = await createPasswordResetLinkAction({ userId: OTHER })

        expect(result.serverError).toBe('Uživatel neexistuje nebo je deaktivovaný')
        expect(mocks.createVerificationValue).not.toHaveBeenCalled()
    })
})

describe('createInvitationAction', () => {
    it('vytvoří pozvánku a pošle e-mail s odkazem', async () => {
        mocks.invitations.hasActiveInvitation.mockResolvedValue(false)
        mocks.invitations.createInvitation.mockResolvedValue('abc')

        const result = await createInvitationAction({ email: 'nova@example.com', role: 'ADMIN' })

        expect(result.serverError).toBeUndefined()
        expect(mocks.invitations.createInvitation).toHaveBeenCalledWith(
            expect.objectContaining({ email: 'nova@example.com', role: 'ADMIN', createdById: ME }),
        )
        expect(mocks.sendEmail).toHaveBeenCalledWith(
            'nova@example.com',
            expect.any(String),
            undefined,
        )
    })

    it('Admin pozvat nesmí', async () => {
        mocks.session.user.role = 'ADMIN'

        const result = await createInvitationAction({ email: 'nova@example.com', role: 'ADMIN' })

        expect(result.serverError).toBe('Nedostatečná oprávnění')
        expect(mocks.invitations.createInvitation).not.toHaveBeenCalled()
    })

    it('nepozve existujícího uživatele', async () => {
        mocks.users.getUserByEmail.mockResolvedValue({ id: ME })

        const result = await createInvitationAction({ email: 'nova@example.com', role: 'ADMIN' })

        expect(result.serverError).toBe('Uživatel s tímto e-mailem už existuje')
        expect(mocks.invitations.createInvitation).not.toHaveBeenCalled()
    })

    it('nepošle druhou pozvánku na stejný e-mail', async () => {
        mocks.invitations.hasActiveInvitation.mockResolvedValue(true)

        const result = await createInvitationAction({ email: 'nova@example.com', role: 'ADMIN' })

        expect(result.serverError).toBe('Na tento e-mail už čeká pozvánka')
    })
})

describe('resendInvitationAction', () => {
    it('obnoví token a pošle e-mail znovu', async () => {
        mocks.invitations.renewInvitation.mockResolvedValue('novy')

        const result = await resendInvitationAction({ invitationId: INVITATION })

        expect(result.serverError).toBeUndefined()
        expect(mocks.invitations.renewInvitation).toHaveBeenCalledWith(INVITATION, expect.any(Date))
        expect(mocks.sendEmail).toHaveBeenCalled()
    })

    it('znovu odeslat jde nejdřív za minutu', async () => {
        mocks.invitations.getInvitationById.mockResolvedValue({
            ...invitation,
            expiresAt: sentMinutesAgo(0),
        })

        const result = await resendInvitationAction({ invitationId: INVITATION })

        expect(result.serverError).toBe('Pozvánku lze znovu odeslat nejdříve za minutu')
        expect(mocks.sendEmail).not.toHaveBeenCalled()
    })

    it('smaže pozvánku, když účet mezitím vznikl', async () => {
        mocks.users.getUserByEmail.mockResolvedValue({ id: ME })

        const result = await resendInvitationAction({ invitationId: INVITATION })

        expect(result.serverError).toBe(
            'Uživatel s tímto e-mailem už existuje, pozvánka byla smazána',
        )
        expect(mocks.invitations.deleteInvitation).toHaveBeenCalledWith(INVITATION)
        expect(mocks.sendEmail).not.toHaveBeenCalled()
    })
})

describe('createInvitationLinkAction', () => {
    it('vrátí odkaz s novým tokenem bez odeslání e-mailu', async () => {
        mocks.invitations.renewInvitation.mockResolvedValue('novy')

        const result = await createInvitationLinkAction({ invitationId: INVITATION })

        expect(result.data?.url).toBe('http://admin.test/activate?token=novy')
        expect(mocks.sendEmail).not.toHaveBeenCalled()
    })
})

describe('updateInvitationRoleAction', () => {
    it('změní roli pozvánky', async () => {
        const result = await updateInvitationRoleAction({
            invitationId: INVITATION,
            role: 'SUPERADMIN',
        })

        expect(result.serverError).toBeUndefined()
        expect(mocks.invitations.updateInvitationRole).toHaveBeenCalledWith(
            INVITATION,
            'SUPERADMIN',
        )
    })

    it('Admin roli pozvánky nezmění', async () => {
        mocks.session.user.role = 'ADMIN'

        const result = await updateInvitationRoleAction({
            invitationId: INVITATION,
            role: 'SUPERADMIN',
        })

        expect(result.serverError).toBe('Nedostatečná oprávnění')
        expect(mocks.invitations.updateInvitationRole).not.toHaveBeenCalled()
    })
})

describe('deleteInvitationAction', () => {
    it('smaže pozvánku', async () => {
        const result = await deleteInvitationAction({ invitationId: INVITATION })

        expect(result.serverError).toBeUndefined()
        expect(mocks.invitations.deleteInvitation).toHaveBeenCalledWith(INVITATION)
    })

    it('neexistující pozvánku ohlásí', async () => {
        mocks.invitations.deleteInvitation.mockResolvedValue(false)

        const result = await deleteInvitationAction({ invitationId: INVITATION })

        expect(result.serverError).toBe('Pozvánka neexistuje')
    })
})
