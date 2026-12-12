import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { createDateZone } from './date-zone'

const siteDate = createDateZone('Europe/Prague')

describe('createDateZone', () => {
    it('testy běží v jiné zóně procesu než zóna webu (vitest.config.ts)', () => {
        expect(new Date(2027, 0, 15).getTimezoneOffset()).toBe(300)
    })

    it('výchozí zóna je Europe/Prague', () => {
        expect(createDateZone().timeZone).toBe('Europe/Prague')
    })

    it('neplatná zóna vyhodí RangeError hned', () => {
        expect(() => createDateZone('Europe/Praha')).toThrow(RangeError)
    })
})

describe('dnes a teď', () => {
    beforeEach(() => {
        vi.useFakeTimers()
        // V New Yorku (zóna procesu v testech) je ještě 14. 3., v Praze už 15. 3.
        vi.setSystemTime(new Date('2027-03-14T23:30:00Z'))
    })
    afterEach(() => {
        vi.useRealTimers()
    })

    it('today a now v zóně webu, ne v zóně procesu', () => {
        expect(siteDate.today()).toBe('2027-03-15')
        expect(siteDate.now()).toEqual({ year: 2027, month: 3, day: 15, hours: 0, minutes: 30 })
    })
})

describe('okamžik ↔ den', () => {
    it('toIsoDate vezme den v zóně', () => {
        expect(siteDate.toIsoDate(new Date('2027-03-14T23:30:00Z'))).toBe('2027-03-15')
        expect(siteDate.toIsoDate(new Date('2027-03-14T22:59:59Z'))).toBe('2027-03-14')
    })

    it('startOfDay je půlnoc v zóně, i ve dnech přechodu času', () => {
        expect(siteDate.startOfDay('2027-03-15').toISOString()).toBe('2027-03-14T23:00:00.000Z')
        expect(siteDate.startOfDay('2027-07-01').toISOString()).toBe('2027-06-30T22:00:00.000Z')
        expect(siteDate.startOfDay('2027-03-28').toISOString()).toBe('2027-03-27T23:00:00.000Z')
        expect(siteDate.startOfDay('2027-10-31').toISOString()).toBe('2027-10-30T22:00:00.000Z')
    })

    it('startOfDay odmítne neplatné datum', () => {
        expect(() => siteDate.startOfDay('2027-02-30')).toThrow(RangeError)
    })

    it('dayRange je polootevřený a zahrne celý poslední den', () => {
        const { start, end } = siteDate.dayRange('2027-03-01', '2027-03-31')
        expect(start?.toISOString()).toBe('2027-02-28T23:00:00.000Z')
        // 1. 4. už letní čas
        expect(end?.toISOString()).toBe('2027-03-31T22:00:00.000Z')
    })

    it('dayRange bez strany vrací null', () => {
        expect(siteDate.dayRange(null, '2027-03-31').start).toBeNull()
        expect(siteDate.dayRange('2027-03-01').end).toBeNull()
    })
})

describe('toIsoDateTime a toInstant', () => {
    it('okamžik jako ISO s offsetem zóny, tam a zpět beze ztráty sekund', () => {
        const instant = new Date('2027-03-15T13:23:17Z')
        const value = siteDate.toIsoDateTime(instant)
        expect(value).toBe('2027-03-15T14:23:17+01:00')
        expect(siteDate.toInstant(value).getTime()).toBe(instant.getTime())
        expect(siteDate.toIsoDateTime(new Date('2027-07-15T07:30:00Z'))).toBe(
            '2027-07-15T09:30:00+02:00',
        )
    })

    it('toInstant: datum = začátek dne, čas bez zóny = čas na zdi v zóně', () => {
        expect(siteDate.toInstant('2027-03-15').toISOString()).toBe('2027-03-14T23:00:00.000Z')
        expect(siteDate.toInstant('2027-07-15T09:30').toISOString()).toBe(
            '2027-07-15T07:30:00.000Z',
        )
        expect(siteDate.toInstant('2027-07-15T09:30:00Z').toISOString()).toBe(
            '2027-07-15T09:30:00.000Z',
        )
    })

    it.each(['', '15.03.2027', '2027-02-30', '2027-03-15T25:00'])(
        'toInstant odmítne „%s“',
        value => {
            expect(() => siteDate.toInstant(value)).toThrow(RangeError)
        },
    )
})

describe('formátování', () => {
    it('formatDate: okamžik jako den v zóně, ISO datum beze změny', () => {
        expect(siteDate.formatDate(new Date('2027-03-14T23:30:00Z'))).toBe('15. 3. 2027')
        expect(siteDate.formatDate('2027-03-15')).toBe('15. 3. 2027')
        expect(siteDate.formatDate('2027-03-15', { day: 'numeric', month: 'long' })).toBe(
            '15. března',
        )
    })

    it('formatDateTime v zóně webu', () => {
        expect(siteDate.formatDateTime(new Date('2027-03-15T08:30:00Z'))).toBe('15. 3. 2027 9:30')
        expect(siteDate.formatDateTime('2027-07-15T09:30:00+02:00')).toBe('15. 7. 2027 9:30')
    })

    it('dlouhý tvar s názvem měsíce, čas v zóně webu', () => {
        expect(siteDate.formatLongDate('2027-03-15')).toBe('15. března 2027')
        expect(siteDate.formatLongDate(new Date('2027-03-14T23:30:00Z'))).toBe('15. března 2027')
        expect(siteDate.formatLongDateTime('2027-07-15T07:30:00Z')).toBe('15. července 2027 v 9:30')
        expect(siteDate.formatLongDateTime(new Date('2027-12-11T15:45:00Z'))).toBe(
            '11. prosince 2027 v 16:45',
        )
    })

    it('jiný jazyk', () => {
        const en = createDateZone('Europe/Prague', { locale: 'en-GB' })
        expect(en.formatDate('2027-03-15')).toBe('15/03/2027')
    })

    it('neplatná hodnota vyhodí RangeError', () => {
        expect(() => siteDate.formatDate('2027-02-30')).toThrow(RangeError)
        expect(() => siteDate.formatDateTime('zítra')).toThrow(RangeError)
        expect(() => siteDate.formatLongDate('2027-02-30')).toThrow(RangeError)
    })
})

describe('formatRelative', () => {
    const now = new Date('2027-03-15T12:00:00Z')
    const ago = (seconds: number) => new Date(now.getTime() - seconds * 1000)

    it('popíše uplynulý čas od nejvhodnější jednotky', () => {
        expect(siteDate.formatRelative(ago(20), now)).toBe('nyní')
        expect(siteDate.formatRelative(ago(5 * 60), now)).toBe('před 5 minutami')
        expect(siteDate.formatRelative(ago(3 * 60 * 60), now)).toBe('před 3 hodinami')
        expect(siteDate.formatRelative(ago(5 * 24 * 60 * 60), now)).toBe('před 5 dny')
        expect(siteDate.formatRelative(ago(90 * 24 * 60 * 60), now)).toBe('před 3 měsíci')
        expect(siteDate.formatRelative(ago(800 * 24 * 60 * 60), now)).toBe('před 2 lety')
    })

    it('zaokrouhluje dolů: 47 hodin je včera', () => {
        expect(siteDate.formatRelative(ago(47 * 60 * 60), now)).toBe('včera')
        expect(siteDate.formatRelative(ago(48 * 60 * 60), now)).toBe('předevčírem')
    })

    it('umí i budoucnost', () => {
        expect(siteDate.formatRelative(new Date(now.getTime() + 2 * 60 * 60 * 1000), now)).toBe(
            'za 2 hodiny',
        )
    })
})
