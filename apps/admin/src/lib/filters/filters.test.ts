import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
    createToken,
    DATE_OPERATORS,
    ENTITY_OPERATORS,
    filterData,
    getAvailableTokenTypes,
    getValueDisplay,
    matchDate,
    matchMultiSelect,
    matchNumber,
    matchValue,
    NUMBER_OPERATORS,
    parseListState,
    parseTokens,
    PRESENCE_OPERATORS,
    serializeTokens,
    writeListState,
    type Token,
    type TokenConfig,
} from '.'

const CONFIGS: TokenConfig[] = [
    { type: 'term', title: 'Hledat', operators: null },
    {
        type: 'state',
        title: 'Stav',
        unique: true,
        operators: [...ENTITY_OPERATORS, ...PRESENCE_OPERATORS],
        options: [{ value: 'draft', title: 'Koncept' }],
    },
    {
        type: 'time',
        title: 'Čas',
        operators: NUMBER_OPERATORS,
        valueInputType: 'number',
        suffix: 'min',
    },
    { type: 'date', title: 'Datum', operators: DATE_OPERATORS, valueInputType: 'date' },
    { type: 'secret', title: 'Autor', operators: ENTITY_OPERATORS, hidden: true },
]

const token = (type: string, operator: string | null, value: string | string[]): Token => ({
    id: type,
    type,
    operator,
    value,
})

describe('tokeny', () => {
    it('nabídka je podle abecedy, hledání na konci, bez skrytých a použitých', () => {
        const titles = (tokens: Token[]) =>
            getAvailableTokenTypes(CONFIGS, tokens).map(config => config.title)

        expect(titles([])).toEqual(['Čas', 'Datum', 'Stav', 'Hledat'])
        expect(titles([token('state', '=', 'draft')])).toEqual(['Čas', 'Datum', 'Hledat'])
    })

    it('zobrazí hodnotu názvem, číslem s jednotkou a datem', () => {
        const display = (item: Token) => {
            const config = CONFIGS.find(({ type }) => type === item.type)

            return config ? getValueDisplay(item, config) : ''
        }

        expect(display(token('state', '||', ['draft', 'x']))).toBe('Koncept, x')
        expect(display(token('time', '><', ['10', '30.5']))).toBe('10 min – 30,5 min')
        expect(display(token('date', '=', '2026-12-24'))).toBe('24. 12. 2026')
    })

    it('nový token má výchozí operátor', () => {
        const config = CONFIGS.find(({ type }) => type === 'state')

        expect(config && createToken(config)).toMatchObject({ operator: '=', value: '' })
    })
})

describe('adresa', () => {
    it('zapíše a přečte hotové tokeny', () => {
        const tokens = [token('state', '||', ['draft']), token('time', '>', '10')]

        expect(parseTokens(serializeTokens([...tokens, token('date', '=', '')]), CONFIGS)).toEqual(
            tokens.map(item => expect.objectContaining({ ...item, id: expect.any(String) })),
        )
    })

    it.each([
        'neplatný json',
        '{}',
        '[["x","=","a"]]',
        '[["state","~","a"]]',
        '[["state","=",["a"]]]',
        '[["state","||","a"]]',
        '[["state","=",5]]',
        '[["time","=","abc"]]',
        '[["term","=","abc"]]',
        '[["state","=",""]]',
    ])('zahodí %s', raw => {
        expect(parseTokens(raw, CONFIGS)).toEqual([])
    })

    it('jedinečný typ vezme jen jednou', () => {
        expect(parseTokens('[["state","=","a"],["state","=","b"]]', CONFIGS)).toHaveLength(1)
    })

    it('výchozí pohled do adresy nepíše, prázdný filtr ano', () => {
        const config = {
            tokens: CONFIGS,
            sortableIds: ['name'],
            defaultTokens: [token('state', '=', 'draft')],
        }
        const write = (tokens: Token[]) =>
            writeListState(
                new URLSearchParams('a=1'),
                { tokens, sorting: null, page: 1, pageSize: 50 },
                config,
            )

        expect(write(config.defaultTokens).toString()).toBe('a=1')
        expect(write([]).get('f')).toBe('[]')
        expect(parseListState(new URLSearchParams(), config).tokens).toEqual(config.defaultTokens)
        expect(parseListState(write([]), config).tokens).toEqual([])
    })

    it('řazení a stránku přečte jen platné', () => {
        const read = (query: string) =>
            parseListState(new URLSearchParams(query), { tokens: [], sortableIds: ['name'] })

        expect(read('sort=name:desc&page=3&size=all')).toMatchObject({
            sorting: { id: 'name', isDesc: true },
            page: 3,
            pageSize: 'all',
        })
        expect(read('sort=password:asc&page=-1')).toMatchObject({ sorting: null, page: 1 })
    })
})

describe('filtrování na klientovi', () => {
    it('jedna hodnota, prázdná projde jen negací', () => {
        expect(matchValue('a', token('x', '=', 'a'))).toBe(true)
        expect(matchValue('b', token('x', '!||', ['a', 'b']))).toBe(false)
        expect(matchValue(null, token('x', '!=', 'a'))).toBe(true)
        expect(matchValue(null, token('x', 'is-empty', '∅'))).toBe(true)
    })

    it('více hodnot', () => {
        expect(matchMultiSelect(['a', 'b'], token('x', '||', ['b', 'c']))).toBe(true)
        expect(matchMultiSelect(['a', 'b'], token('x', '&&', ['b', 'c']))).toBe(false)
        expect(matchMultiSelect(['a'], token('x', '!||', ['b']))).toBe(true)
    })

    it('čísla včetně rozsahu a textového zápisu', () => {
        expect(matchNumber('30.5', token('x', '><', ['40', '10']))).toBe(true)
        expect(matchNumber(10, token('x', '>', '10'))).toBe(false)
        expect(matchNumber(null, token('x', '<', '10'))).toBe(false)
        expect(matchNumber(0, token('x', '=', '0'))).toBe(true)
    })

    it('spojí podmínky, hledá bez diakritiky a přidá záznamy ze serveru', () => {
        const data = [
            { name: 'Třtinový cukr', state: 'draft' },
            { name: 'Cukr', state: 'done' },
            { name: 'Med', state: 'draft' },
        ]
        const config = {
            matchers: {
                state: (item: (typeof data)[number], t: Token) => matchValue(item.state, t),
            },
            getSearchTexts: (item: (typeof data)[number]) => [item.name],
        }
        const tokens = [token('state', '=', 'draft'), token('term', null, ' TRTIN ')]
        const names = (items: typeof data) => items.map(item => item.name)

        expect(names(filterData(data, tokens, config))).toEqual(['Třtinový cukr'])
        expect(
            names(
                filterData(
                    data,
                    tokens,
                    config,
                    (item, term) => item.name === 'Med' && term === 'trtin',
                ),
            ),
        ).toEqual(['Třtinový cukr', 'Med'])
    })
})

describe('datum', () => {
    beforeEach(() => {
        // V Praze už je středa 25. 11. 0:30, v UTC ještě úterý.
        vi.useFakeTimers({ now: new Date('2026-11-24T23:30:00Z') })
    })
    afterEach(() => {
        vi.useRealTimers()
    })

    it.each([
        ['=', 'today', '2026-11-24T23:00:00Z', true],
        ['=', 'today', '2026-11-24T22:59:00Z', false],
        ['=', 'this-week', '2026-11-29T22:59:00Z', true],
        ['=', 'last-month', '2026-10-31T22:59:00Z', true],
        ['=', 'this-quarter', '2026-09-30T22:00:00Z', true],
        ['=', 'last-year', '2026-01-01T00:00:00Z', false],
        ['<', '2026-11-20', '2026-11-19T22:59:00Z', true],
        ['>', '2026-11-20', '2026-11-20T12:00:00Z', false],
        ['=', 'past', '2026-11-24T12:00:00Z', true],
    ])('%s %s pro %s je %s', (operator, value, instant, expected) => {
        expect(matchDate(new Date(instant), token('x', operator, value))).toBe(expected)
    })

    it('rozsah je včetně obou dnů i v opačném pořadí', () => {
        const range = token('x', '><', ['2026-11-20', '2026-11-10'])

        expect(matchDate(new Date('2026-11-20T22:00:00Z'), range)).toBe(true)
        expect(matchDate(new Date('2026-11-20T23:30:00Z'), range)).toBe(false)
    })
})
