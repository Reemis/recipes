import { beforeEach, describe, expect, it, vi } from 'vitest'

const ME = '01900000-0000-7000-8000-000000000001'
const OTHER = '01900000-0000-7000-8000-000000000002'
const INVITATION = '01900000-0000-7000-8000-000000000003'

const mocks = vi.hoisted(() => ({
    session: { user: { id: '', name: 'Správce', role: 'SUPERADMIN' } },
    users: {
        getUserById: vi.fn(),
        getUserByEmail: vi.fn(),
        updateUser: vi.fn(),
        deactivateUser: vi.fn(),
        reactivateUser: vi.fn(),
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
vi.mock('@/lib/auth/session', () => ({ getServerSession: async () => mocks.session }))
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
    createPasswordResetLinkAction,
    deactivateUserAction,
    reactivateUserAction,
    resendInvitationAction,
    updateInvitationRoleAction,
    updateUserAction,
} = await import('./actions')

const invitation = { id: INVITATION, email: 'nova@example.com', role: 'ADMIN' }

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
    mocks.session.user = { id: ME, name: 'Správce', role: 'SUPERADMIN' }
    mocks.sendEmail.mockResolvedValue(undefined)
    mocks.users.getUserByEmail.mockResolvedValue(null)
    mocks.invitations.getInvitationById.mockResolvedValue(invitation)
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

        expect(result.serverError).toBe('Nemůžeš změnit vlastní roli')
        expect(mocks.users.updateUser).not.toHaveBeenCalled()
    })

    it('vlastní jméno změní', async () => {
        mocks.users.getUserById.mockResolvedValue(activeUser(ME, 'SUPERADMIN'))

        const result = await updateUserAction({ userId: ME, name: 'Já', role: 'SUPERADMIN' })

        expect(result.serverError).toBeUndefined()
        expect(mocks.users.updateUser).toHaveBeenCalled()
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

        expect(result.serverError).toBe('Nemůžeš deaktivovat sám sebe')
        expect(mocks.users.deactivateUser).not.toHaveBeenCalled()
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
        expect(result.data?.url).toBe(`http://admin.test/reset-password?token=${token}`)
    })

    it('pro sebe odkaz nevytvoří', async () => {
        const result = await createPasswordResetLinkAction({ userId: ME })

        expect(result.serverError).toBe('Vlastní heslo si změň v profilu')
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
