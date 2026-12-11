import { describe, expect, it } from 'vitest'

import type { PlainDateTime } from './plain'
import {
    assertTimeZone,
    formatInstantInZone,
    formatIsoDateTime,
    isIsoDateTime,
    normalizeWallTime,
    parseIsoDateTime,
    wallTimeAt,
    zonedInstant,
    zoneOffsetMinutes,
} from './zone'

const PRAGUE = 'Europe/Prague'
const NEW_YORK = 'America/New_York'

const p = (year: number, month: number, day: number, hours = 0, minutes = 0): PlainDateTime => ({
    year,
    month,
    day,
    hours,
    minutes,
})

describe('wallTimeAt a zoneOffsetMinutes', () => {
    it('čas na zdi v zóně, ne v zóně procesu', () => {
        const instant = Date.UTC(2027, 6, 15, 22, 30)
        expect(wallTimeAt(instant, PRAGUE)).toEqual(p(2027, 7, 16, 0, 30))
        expect(wallTimeAt(new Date(instant), NEW_YORK)).toEqual(p(2027, 7, 15, 18, 30))
    })

    it('offset podle data', () => {
        expect(zoneOffsetMinutes(Date.UTC(2027, 0, 15), PRAGUE)).toBe(60)
        expect(zoneOffsetMinutes(Date.UTC(2027, 6, 15), PRAGUE)).toBe(120)
        expect(zoneOffsetMinutes(Date.UTC(2027, 0, 15), NEW_YORK)).toBe(-300)
    })
})

describe('formatIsoDateTime — letní čas', () => {
    it('zimní čas +01:00, letní +02:00 podle cílového data, ne podle dneška', () => {
        expect(formatIsoDateTime(p(2027, 1, 15, 9, 30), PRAGUE)).toBe('2027-01-15T09:30:00+01:00')
        expect(formatIsoDateTime(p(2027, 7, 15, 9, 30), PRAGUE)).toBe('2027-07-15T09:30:00+02:00')
    })

    it('neexistující čas při přechodu na letní (28. 3. 2027 2:30) posune o hodinu dopředu', () => {
        expect(formatIsoDateTime(p(2027, 3, 28, 2, 30), PRAGUE)).toBe('2027-03-28T03:30:00+02:00')
        expect(normalizeWallTime(p(2027, 3, 28, 2, 30), PRAGUE)).toEqual(p(2027, 3, 28, 3, 30))
        expect(formatIsoDateTime(p(2027, 3, 28, 1, 59), PRAGUE)).toBe('2027-03-28T01:59:00+01:00')
        expect(formatIsoDateTime(p(2027, 3, 28, 3, 0), PRAGUE)).toBe('2027-03-28T03:00:00+02:00')
    })

    it('dvojznačný čas při přechodu zpět (31. 10. 2027 2:30) dostane dřívější okamžik', () => {
        expect(formatIsoDateTime(p(2027, 10, 31, 2, 30), PRAGUE)).toBe('2027-10-31T02:30:00+02:00')
        expect(zonedInstant(p(2027, 10, 31, 2, 30), PRAGUE)).toBe(Date.UTC(2027, 9, 31, 0, 30))
    })

    it('jiná zóna má vlastní offset', () => {
        expect(formatIsoDateTime(p(2027, 1, 15, 9, 30), NEW_YORK)).toBe('2027-01-15T09:30:00-05:00')
        expect(formatIsoDateTime(p(2027, 7, 15, 9, 30), 'UTC')).toBe('2027-07-15T09:30:00+00:00')
    })

    it('hodnota je okamžik: new Date(value) sedí s časem v zóně', () => {
        expect(new Date(formatIsoDateTime(p(2027, 7, 15, 9, 30), PRAGUE)).getTime()).toBe(
            Date.UTC(2027, 6, 15, 7, 30),
        )
    })
})

describe('formatInstantInZone', () => {
    it('nechá sekundy, zahodí milisekundy', () => {
        const instant = new Date(Date.UTC(2027, 2, 15, 13, 23, 17, 456))
        expect(formatInstantInZone(instant, PRAGUE)).toBe('2027-03-15T14:23:17+01:00')
        expect(new Date(formatInstantInZone(instant, PRAGUE)).getTime()).toBe(
            Date.UTC(2027, 2, 15, 13, 23, 17),
        )
    })

    it('okamžik po půlnoci v zóně patří do dalšího dne', () => {
        expect(formatInstantInZone(Date.UTC(2027, 2, 14, 23, 30), PRAGUE)).toBe(
            '2027-03-15T00:30:00+01:00',
        )
    })

    it('druhá 2:30 při přechodu zpět má zimní offset', () => {
        expect(formatInstantInZone(Date.UTC(2027, 9, 31, 1, 30), PRAGUE)).toBe(
            '2027-10-31T02:30:00+01:00',
        )
    })
})

describe('parseIsoDateTime', () => {
    it('okamžik se zónou převede do zóny', () => {
        expect(parseIsoDateTime('2027-03-15T08:30:00.000Z', PRAGUE)).toEqual(p(2027, 3, 15, 9, 30))
        expect(parseIsoDateTime('2027-07-15T09:30:00+02:00', NEW_YORK)).toEqual(
            p(2027, 7, 15, 3, 30),
        )
    })

    it('čas bez zóny je čas na zdi v zóně', () => {
        expect(parseIsoDateTime('2027-03-15T09:30', NEW_YORK)).toEqual(p(2027, 3, 15, 9, 30))
    })

    it('tam a zpět beze ztráty, i v létě a při přechodu zpět', () => {
        for (const value of [
            p(2027, 1, 15, 9, 30),
            p(2027, 7, 15, 9, 30),
            p(2027, 10, 31, 2, 30),
        ]) {
            expect(parseIsoDateTime(formatIsoDateTime(value, PRAGUE), PRAGUE)).toEqual(value)
        }
    })

    it.each(['', null, undefined, '2027-03-15', '15.03.2027 09:30', '2027-03-15T25:00', 'zítra'])(
        'neplatné „%s“ je null',
        value => {
            expect(parseIsoDateTime(value, PRAGUE)).toBeNull()
        },
    )
})

describe('isIsoDateTime', () => {
    it.each(['2027-03-15T09:30:00+01:00', '2027-03-15T08:30:00.000Z', '2027-03-15T09:30+0100'])(
        'přijme %s',
        value => {
            expect(isIsoDateTime(value)).toBe(true)
        },
    )

    it.each(['2027-03-15', '2027-03-15T09:30', '2027-02-30T09:30:00Z', 'zítra', 42])(
        'odmítne %s',
        value => {
            expect(isIsoDateTime(value)).toBe(false)
        },
    )
})

describe('assertTimeZone', () => {
    it('platná zóna projde, neplatná vyhodí RangeError', () => {
        expect(() => assertTimeZone(PRAGUE)).not.toThrow()
        expect(() => assertTimeZone('Europe/Praha')).toThrow(RangeError)
    })
})
