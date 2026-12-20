import { globSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as z from 'zod'

type TestSession = { user: { id: string; role: string } } | null

let session: TestSession = null

vi.mock('@/lib/auth/session', () => ({ getServerSession: async () => session }))

const { ActionError, defineAction, definePublicAction } = await import('./define-action')

const handler = vi.fn(async () => undefined)
const logError = vi.fn()

const signIn = (role: string) => {
    session = { user: { id: 'ja', role } }
}

beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(logError)
    session = null
})

describe('defineAction', () => {
    const action = defineAction({ name: 'users.test', permission: ['update', 'User'] })
        .inputSchema(z.object({ id: z.uuid() }))
        .action(handler)

    it('bez přihlášení a bez oprávnění neprozradí ani chyby validace', async () => {
        const anonymous = await action({ id: 'neplatne' })

        expect(anonymous.serverError).toBe('Musíte být přihlášeni')
        expect(anonymous.validationErrors).toBeUndefined()

        signIn('ADMIN')

        const forbidden = await action({ id: 'neplatne' })

        expect(forbidden.serverError).toBe('Nedostatečná oprávnění')
        expect(forbidden.validationErrors).toBeUndefined()
        expect(handler).not.toHaveBeenCalled()
    })

    it('s oprávněním předá uživatele a jeho oprávnění', async () => {
        signIn('SUPERADMIN')

        expect((await action({ id: crypto.randomUUID() })).serverError).toBeUndefined()
        expect(handler).toHaveBeenCalledWith(
            expect.objectContaining({ ctx: expect.objectContaining({ user: session?.user }) }),
        )
    })

    it('signed-in stačí přihlášení', async () => {
        const own = defineAction({ name: 'profile.test', permission: 'signed-in' }).action(handler)

        expect((await own()).serverError).toBe('Musíte být přihlášeni')
        signIn('ADMIN')
        expect((await own()).serverError).toBeUndefined()
        expect(handler).toHaveBeenCalledOnce()
    })
})

describe('chyby', () => {
    const failing = (error: Error) =>
        definePublicAction({ name: 'auth.test' }).action(async () => {
            throw error
        })

    it('text ActionError uživatel uvidí, do logu nejde', async () => {
        expect((await failing(new ActionError('Nejde to'))()).serverError).toBe('Nejde to')
        expect(logError).not.toHaveBeenCalled()
    })

    it('jiná chyba skončí obecnou hláškou a v logu je pod jménem akce', async () => {
        const error = new Error('detail z DB')

        expect((await failing(error)()).serverError).not.toContain('detail z DB')
        expect(logError).toHaveBeenCalledWith('[action] auth.test', error)
    })
})

/** Veřejná akce obchází přihlášení, nová se musí přidat i sem. */
const PUBLIC_ACTIONS = ['auth.activateAccount']

describe('akce aplikace', () => {
    const root = path.resolve(import.meta.dirname, '../..')
    const sources = globSync('**/*.{ts,tsx}', { cwd: root })
        .filter(file => !/\.test\.tsx?$/.test(file))
        .map(file => ({ file, source: readFileSync(path.join(root, file), 'utf8') }))
        .filter(({ source }) => /^\s*['"]use server['"]/m.test(source))

    it('každý export server akcí vzniká přes defineAction', () => {
        expect(sources.length).toBeGreaterThan(0)

        const unprotected = sources.flatMap(({ file, source }) =>
            [...source.matchAll(/^export (?!type ).*$/gm)]
                .map(([line]) => line)
                .filter(line => !/= define(Public)?Action\(\{/.test(line))
                .map(line => `${file}: ${line}`),
        )

        expect(unprotected).toEqual([])
    })

    it('jména se neopakují a veřejné jsou jen vyjmenované', () => {
        const source = sources.map(entry => entry.source).join('\n')
        const names = [...source.matchAll(/Action\(\{\s*name: '([^']+)'/g)].map(match => match[1])
        const publicNames = [...source.matchAll(/definePublicAction\(\{\s*name: '([^']+)'/g)].map(
            match => match[1],
        )

        expect(new Set(names).size).toBe(names.length)
        expect(publicNames).toEqual(PUBLIC_ACTIONS)
    })
})
