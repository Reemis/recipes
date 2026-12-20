import { beforeEach, describe, expect, it, vi } from 'vitest'

import { saveTagSchema } from './schema'

const ID = '01900000-0000-7000-8000-000000000001'

const mocks = vi.hoisted(() => ({ saveTag: vi.fn(), deleteTag: vi.fn() }))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('@/lib/auth/session', () => ({
    getServerSession: async () => ({ user: { id: 'ja', role: 'ADMIN' } }),
}))
vi.mock('@repo/data-access', () => ({ tags: mocks }))

const { deleteTagAction, saveTagAction } = await import('./actions')

beforeEach(() => {
    vi.clearAllMocks()
    mocks.saveTag.mockResolvedValue('ok')
})

describe('akce štítků', () => {
    it('uloží štítek s barvou z palety nebo vlastní', async () => {
        await saveTagAction({ id: null, name: ' Rychlé ', color: 'green' })
        expect(mocks.saveTag).toHaveBeenCalledWith({ id: null, name: 'Rychlé', color: 'green' })

        await saveTagAction({ id: null, name: 'Rychlé', color: '#ff0000' })
        expect(mocks.saveTag).toHaveBeenLastCalledWith({
            id: null,
            name: 'Rychlé',
            color: '#ff0000',
        })
    })

    it.each(['lime', '#fff', '#FF0000', '#ff0000;', '#ff00001'])('odmítne barvu %s', color => {
        expect(saveTagSchema.safeParse({ id: null, name: 'Rychlé', color }).success).toBe(false)
    })

    it('obsazený název a neexistující štítek skončí chybou', async () => {
        mocks.saveTag.mockResolvedValue('name-taken')
        mocks.deleteTag.mockResolvedValue(false)

        expect((await saveTagAction({ id: ID, name: 'Rychlé', color: 'red' })).serverError).toBe(
            'Štítek s tímto názvem už existuje',
        )
        expect((await deleteTagAction({ id: ID })).serverError).toBe('Štítek neexistuje')
    })
})
