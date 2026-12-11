import { describe, expect, it } from 'vitest'

import { instantSchema, isoDateSchema, isoDateTimeSchema } from './zod'

describe('isoDateSchema', () => {
    it('datum zůstane stringem', () => {
        expect(isoDateSchema.parse('2027-03-15')).toBe('2027-03-15')
        expect(isoDateSchema.nullable().parse(null)).toBeNull()
    })

    it.each(['2027-02-30', '15.03.2027', '2027-03-15T00:00:00Z', ''])('odmítne „%s“', value => {
        expect(isoDateSchema.safeParse(value).success).toBe(false)
    })
})

describe('isoDateTimeSchema', () => {
    it('okamžik s offsetem zůstane stringem', () => {
        expect(isoDateTimeSchema.parse('2027-03-15T09:30:00+01:00')).toBe(
            '2027-03-15T09:30:00+01:00',
        )
    })

    it.each(['2027-03-15', '2027-03-15T09:30', '2027-02-30T09:30:00Z'])('odmítne „%s“', value => {
        expect(isoDateTimeSchema.safeParse(value).success).toBe(false)
    })
})

describe('instantSchema', () => {
    it('ISO s offsetem převede na Date', () => {
        expect(instantSchema.parse('2027-03-15T09:30:00+01:00')).toEqual(
            new Date('2027-03-15T08:30:00Z'),
        )
    })

    it('Date nechá být (server action ho přenese nativně)', () => {
        const date = new Date('2027-03-15T08:30:00Z')
        expect(instantSchema.parse(date)).toBe(date)
    })

    it('null přes nullable', () => {
        expect(instantSchema.nullable().parse(null)).toBeNull()
    })

    it.each(['2027-03-15', '2027-03-15T09:30', 'zítra'])('odmítne „%s“ (bez zóny)', value => {
        expect(instantSchema.safeParse(value).success).toBe(false)
    })
})
