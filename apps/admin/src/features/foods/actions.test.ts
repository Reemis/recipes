import { beforeEach, describe, expect, it, vi } from 'vitest'

import { saveFoodSchema } from './schema'

const ID = '01900000-0000-7000-8000-000000000001'
const FOOD = { id: null, name: 'Mrkev', group: 'vegetable' as const, inPantry: false }

const mocks = vi.hoisted(() => ({
    saveFood: vi.fn(),
    deleteFood: vi.fn(),
    setFoodInPantry: vi.fn(),
}))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/auth/session', () => ({
    getServerSession: async () => ({ user: { id: 'ja', role: 'ADMIN' } }),
}))
vi.mock('@repo/data-access', () => ({ foods: mocks }))

const { deleteFoodAction, saveFoodAction, setFoodInPantryAction } = await import('./actions')

beforeEach(() => {
    vi.clearAllMocks()
    mocks.saveFood.mockResolvedValue('ok')
})

describe('akce surovin', () => {
    it('Admin uloží surovinu s oříznutým názvem', async () => {
        await saveFoodAction({ ...FOOD, name: ' Mrkev ' })

        expect(mocks.saveFood).toHaveBeenCalledWith(FOOD)
    })

    it('odmítne neznámou skupinu a prázdný název', () => {
        expect(saveFoodSchema.safeParse({ ...FOOD, group: 'toys' }).success).toBe(false)
        expect(saveFoodSchema.safeParse({ ...FOOD, name: '  ' }).success).toBe(false)
    })

    it('obsazený název a neexistující surovina skončí chybou', async () => {
        mocks.saveFood.mockResolvedValue('name-taken')
        mocks.deleteFood.mockResolvedValue(false)

        expect((await saveFoodAction(FOOD)).serverError).toBe('Surovina s tímto názvem už existuje')
        expect((await deleteFoodAction({ id: ID })).serverError).toBe('Surovina neexistuje')
    })

    it('přepne surovinu do spíže, neexistující skončí chybou', async () => {
        mocks.setFoodInPantry.mockResolvedValueOnce(true).mockResolvedValueOnce(false)

        expect(
            (await setFoodInPantryAction({ id: ID, inPantry: true })).serverError,
        ).toBeUndefined()
        expect(mocks.setFoodInPantry).toHaveBeenCalledWith(ID, true)
        expect((await setFoodInPantryAction({ id: ID, inPantry: false })).serverError).toBe(
            'Surovina neexistuje',
        )
    })
})
