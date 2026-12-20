import { describe, expect, it, vi } from 'vitest'

import type { Token } from '.'

vi.stubEnv('DATABASE_URL', 'postgres://localhost/test')

const { and, db, sql, foods } = await import('@repo/db')
const { buildArrayConditions, buildExpressionConditions, buildFilterConditions } =
    await import('./server')

const CONFIG = {
    columns: {
        name: { column: foods.name, type: 'string' as const },
        grams: { column: foods.gramsPer100Ml, type: 'number' as const },
        created: { column: foods.createdAt, type: 'date' as const },
    },
    termColumns: [foods.name],
}

const token = (type: string, operator: string | null, value: string | string[]): Token => ({
    id: type,
    type,
    operator,
    value,
})

const render = (conditions: ReturnType<typeof buildFilterConditions>) => {
    const { sql: query, params } = db
        .select({ id: foods.id })
        .from(foods)
        .where(and(...conditions))
        .toSQL()

    return { where: query.split(' where ')[1] ?? '', params }
}
const build = (...tokens: Token[]) => render(buildFilterConditions(tokens, CONFIG))

describe('buildFilterConditions', () => {
    it('negace zahrnuje NULL', () => {
        expect(build(token('name', '!=', 'a')).where).toBe(
            '("foods"."name" not in ($1) or "foods"."name" is null)',
        )
    })

    it('hledá bez diakritiky a zástupné znaky bere doslova', () => {
        expect(build(token('term', null, 'Žluť_50%'))).toEqual({
            where: 'unaccent("foods"."name") ilike $1',
            params: ['%zlut\\_50\\%%'],
        })
    })

    it('dny začínají půlnocí v Praze, konec rozsahu je výlučný', () => {
        expect(build(token('created', '><', ['2026-12-25', '2026-12-24'])).params).toEqual([
            '2026-12-23T23:00:00.000Z',
            '2026-12-25T23:00:00.000Z',
        ])
    })

    it('rozsah čísel srovná meze', () => {
        expect(build(token('grams', '><', ['30', '10'])).params).toEqual([10, 30])
    })

    it('neznámý typ, nehotový token a neplatná hodnota nefiltrují', () => {
        expect(
            build(token('x', '=', 'a'), token('name', '=', ''), token('created', '=', '2026-02-31'))
                .where,
        ).toBe('')
    })
})

describe('odvozené výrazy a pole', () => {
    it('výraz bere jen povolené hodnoty', () => {
        const run = (value: string[]) =>
            render(buildExpressionConditions([token('s', '||', value)], 's', sql`state`, ['a']))
                .where

        expect(run(['a', 'x'])).toBe('state in ($1)')
        expect(run(['x'])).toBe('')
    })

    it.each([
        ['||', "coalesce(tags, '{}'::text[]) && array[$1]::text[]"],
        ['&&', "coalesce(tags, '{}'::text[]) @> array[$1]::text[]"],
        ['!||', "not (coalesce(tags, '{}'::text[]) && array[$1]::text[])"],
    ])('pole %s', (operator, expected) => {
        const conditions = buildArrayConditions(
            [token('t', operator, ['a'])],
            't',
            sql`tags`,
            () => true,
        )

        expect(render(conditions).where).toBe(expected)
    })
})
