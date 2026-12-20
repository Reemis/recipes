import { describe, expect, it } from 'vitest'

import { formatAmount, sumAmounts, type Amount } from './amounts'

const FLOUR = 54

const sum = (items: Amount[], gramsPer100Ml?: number) => {
    const { amounts, isApproximate } = sumAmounts(items, gramsPer100Ml)

    return `${isApproximate ? 'asi ' : ''}${amounts.map(formatAmount).join(' + ')}`
}

describe('formatAmount', () => {
    it.each<[number | null, Amount['unit'], string]>([
        [1, 'tablespoon', '1 lžíce'],
        [2, 'teaspoon', '2 lžičky'],
        [5, 'tablespoon', '5 lžic'],
        [0.5, 'cup', '0,5 hrnku'],
        [1.5, 'piece', '1,5 kusu'],
        [0, 'piece', '0 kusů'],
        [1.999, 'clove', '2 stroužky'],
        [0.3333, 'l', '0,33 l'],
        [500, 'g', '500 g'],
        [null, 'to-taste', 'dle chuti'],
    ])('%s %s', (value, unit, expected) => {
        expect(formatAmount({ value, unit })).toBe(expected)
    })
})

describe('sumAmounts', () => {
    it('sečte hmotnost i objem napříč jednotkami', () => {
        expect(
            sum([
                { value: 500, unit: 'g' },
                { value: 1, unit: 'kg' },
            ]),
        ).toBe('1,5 kg')
        expect(
            sum([
                { value: 10, unit: 'dkg' },
                { value: 50, unit: 'g' },
            ]),
        ).toBe('150 g')
        expect(
            sum([
                { value: 2, unit: 'dl' },
                { value: 0.5, unit: 'l' },
            ]),
        ).toBe('7 dl')
    })

    it('desetinná čísla nezanesou chybu', () => {
        expect(
            sum([
                { value: 0.1, unit: 'kg' },
                { value: 0.2, unit: 'kg' },
            ]),
        ).toBe('300 g')
    })

    it('stejné lžíce nechá lžícemi, různé míry převede', () => {
        expect(
            sum([
                { value: 2, unit: 'tablespoon' },
                { value: 3, unit: 'tablespoon' },
            ]),
        ).toBe('5 lžic')
        expect(
            sum([
                { value: 2, unit: 'tablespoon' },
                { value: 1, unit: 'teaspoon' },
            ]),
        ).toBe('35 ml')
    })

    it('gramy a lžíce sloučí jen u suroviny se známou vahou', () => {
        const items: Amount[] = [
            { value: 200, unit: 'g' },
            { value: 3, unit: 'tablespoon' },
        ]

        expect(sum(items, FLOUR)).toBe('asi 225 g')
        expect(sum(items)).toBe('200 g + 3 lžíce')
    })

    it('samotný objem na gramy nepřevádí', () => {
        expect(sum([{ value: 3, unit: 'tablespoon' }], FLOUR)).toBe('3 lžíce')
    })

    it('kusy sčítá podle jednotky a nic neztratí', () => {
        expect(
            sum([
                { value: 2, unit: 'piece' },
                { value: 3, unit: 'piece' },
            ]),
        ).toBe('5 kusů')
        expect(
            sum([
                { value: 3, unit: 'clove' },
                { value: 10, unit: 'g' },
            ]),
        ).toBe('10 g + 3 stroužky')
        expect(
            sum([
                { value: null, unit: 'to-taste' },
                { value: 1, unit: 'pinch' },
                { value: null, unit: 'to-taste' },
            ]),
        ).toBe('dle chuti + 1 špetka')
    })
})
