import { describe, expect, it } from 'vitest'

import {
    addDays,
    compareIsoDates,
    formatIsoDate,
    isIsoDate,
    parseIsoDate,
    plainDateTime,
    withTime,
    type PlainDateTime,
} from './plain'

const p = (year: number, month: number, day: number, hours = 0, minutes = 0): PlainDateTime => ({
    year,
    month,
    day,
    hours,
    minutes,
})

describe('plainDateTime', () => {
    it('platné složky', () => {
        expect(plainDateTime(2028, 2, 29, 23, 59)).toEqual(p(2028, 2, 29, 23, 59))
        expect(plainDateTime(50, 1, 1)).toEqual(p(50, 1, 1))
    })

    it.each([
        [2027, 2, 29],
        [2027, 4, 31],
        [2027, 13, 1],
        [2027, 0, 1],
        [0, 1, 1],
    ])('neexistující den %i-%i-%i', (y, m, d) => {
        expect(plainDateTime(y, m, d)).toBeNull()
    })

    it('neexistující čas', () => {
        expect(plainDateTime(2027, 3, 15, 24, 0)).toBeNull()
        expect(plainDateTime(2027, 3, 15, 9, 60)).toBeNull()
        expect(plainDateTime(2027, 3, 15, 9.5, 0)).toBeNull()
    })
})

describe('withTime', () => {
    it('vezme den z hodnoty a čas z parametru', () => {
        expect(withTime(p(2027, 3, 15, 22, 0), { hours: 9, minutes: 30 })).toEqual(
            p(2027, 3, 15, 9, 30),
        )
        expect(withTime({ year: 2027, month: 3, day: 15 }, { hours: 0, minutes: 0 })).toEqual(
            p(2027, 3, 15),
        )
    })
})

describe('ISO datum', () => {
    it('tam a zpět beze změny, i rok < 100', () => {
        expect(parseIsoDate('2027-03-15')).toEqual({ year: 2027, month: 3, day: 15 })
        expect(formatIsoDate({ year: 2027, month: 3, day: 5 })).toBe('2027-03-05')
        expect(formatIsoDate({ year: 50, month: 1, day: 1 })).toBe('0050-01-01')
        expect(parseIsoDate('0050-01-01')).toEqual({ year: 50, month: 1, day: 1 })
    })

    it.each(['', null, undefined, '2027-02-30', '2027-3-15', '15.03.2027', '2027-03-15T00:00'])(
        'neplatné „%s“',
        value => {
            expect(parseIsoDate(value)).toBeNull()
            expect(isIsoDate(value)).toBe(false)
        },
    )

    it('isIsoDate', () => {
        expect(isIsoDate('2028-02-29')).toBe(true)
        expect(isIsoDate(20280229)).toBe(false)
    })
})

describe('addDays', () => {
    it('přes konec měsíce, roku a přestupný den', () => {
        expect(addDays('2027-01-31', 1)).toBe('2027-02-01')
        expect(addDays('2027-12-31', 1)).toBe('2028-01-01')
        expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
        expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
    })

    it('přechod na letní čas den neposune (počítá se v kalendáři, ne v hodinách)', () => {
        expect(addDays('2027-03-27', 1)).toBe('2027-03-28')
        expect(addDays('2027-03-28', 1)).toBe('2027-03-29')
        expect(addDays('2027-10-31', 1)).toBe('2027-11-01')
    })

    it('neplatné datum vyhodí RangeError', () => {
        expect(() => addDays('2027-02-30', 1)).toThrow(RangeError)
    })
})

describe('compareIsoDates', () => {
    it('řadí chronologicky', () => {
        expect(['2027-03-15', '2026-12-31', '2027-01-01'].sort(compareIsoDates)).toEqual([
            '2026-12-31',
            '2027-01-01',
            '2027-03-15',
        ])
    })
})
