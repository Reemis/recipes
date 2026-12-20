import { beforeEach, describe, expect, it, vi } from 'vitest'

const ID = '01900000-0000-7000-8000-000000000001'
const PARENT = '01900000-0000-7000-8000-000000000002'

let session: { user: { id: string; role: string } } | null = null

const mocks = vi.hoisted(() => ({ saveCategory: vi.fn(), deleteCategory: vi.fn() }))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/auth/session', () => ({ getServerSession: async () => session }))
vi.mock('@repo/data-access', () => ({ categories: mocks }))

const { deleteCategoryAction, saveCategoryAction } = await import('./actions')

beforeEach(() => {
    vi.clearAllMocks()
    session = { user: { id: 'ja', role: 'ADMIN' } }
    mocks.saveCategory.mockResolvedValue('ok')
    mocks.deleteCategory.mockResolvedValue('ok')
})

describe('saveCategoryAction', () => {
    it('Admin uloží kategorii, prázdná nadřazená je hlavní kategorie', async () => {
        await saveCategoryAction({ id: null, name: ' Polévky ', parentId: '' })
        await saveCategoryAction({ id: ID, name: 'Vývary', parentId: PARENT })

        expect(mocks.saveCategory.mock.calls).toEqual([
            [{ id: null, name: 'Polévky', parentId: null }],
            [{ id: ID, name: 'Vývary', parentId: PARENT }],
        ])
    })

    it('výsledek z databáze převede na srozumitelnou chybu', async () => {
        mocks.saveCategory.mockResolvedValue('name-taken')

        const result = await saveCategoryAction({ id: null, name: 'Polévky', parentId: '' })

        expect(result.serverError).toBe('Kategorie s tímto názvem už existuje')
    })

    it('prázdný název a přihlášení hlídá před zápisem', async () => {
        const invalid = await saveCategoryAction({ id: null, name: '  ', parentId: '' })

        expect(invalid.validationErrors).toBeDefined()

        session = null

        const anonymous = await saveCategoryAction({ id: null, name: 'Polévky', parentId: '' })

        expect(anonymous.serverError).toBe('Musíte být přihlášeni')
        expect(mocks.saveCategory).not.toHaveBeenCalled()
    })
})

describe('deleteCategoryAction', () => {
    it('kategorii s podkategoriemi nesmaže', async () => {
        mocks.deleteCategory.mockResolvedValue('has-children')

        expect((await deleteCategoryAction({ id: ID })).serverError).toBe(
            'Kategorii nelze smazat, dokud obsahuje podkategorie',
        )
    })
})
