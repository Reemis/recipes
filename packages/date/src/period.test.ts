import { describe, expect, it, vi } from 'vitest'

import { createDateZone, isDatePeriod, periodDays, type DatePeriod } from '.'

describe('periodDays', () => {
    // Středa.
    it.each<[DatePeriod, string | null, string]>([
        ['today', '2026-11-25', '2026-11-25'],
        ['yesterday', '2026-11-24', '2026-11-24'],
        ['tomorrow', '2026-11-26', '2026-11-26'],
        ['this-week', '2026-11-23', '2026-11-29'],
        ['last-week', '2026-11-16', '2026-11-22'],
        ['last-7-days', '2026-11-19', '2026-11-25'],
        ['last-30-days', '2026-10-27', '2026-11-25'],
        ['this-month', '2026-11-01', '2026-11-30'],
        ['last-month', '2026-10-01', '2026-10-31'],
        ['this-quarter', '2026-10-01', '2026-12-31'],
        ['last-quarter', '2026-07-01', '2026-09-30'],
        ['this-year', '2026-01-01', '2026-12-31'],
        ['last-year', '2025-01-01', '2025-12-31'],
        ['past', null, '2026-11-24'],
    ])('%s', (period, from, to) => {
        expect(periodDays(period, '2026-11-25')).toEqual({ from, to })
    })

    it('přes začátek roku a přestupný únor', () => {
        expect(periodDays('last-month', '2027-01-15').from).toBe('2026-12-01')
        expect(periodDays('last-quarter', '2027-01-15').from).toBe('2026-10-01')
        expect(periodDays('this-month', '2028-02-10').to).toBe('2028-02-29')
        // Neděle patří do týdne, který začal předchozím pondělím.
        expect(periodDays('this-week', '2026-11-29').from).toBe('2026-11-23')
    })
})

it('období v zóně se počítá podle jejího dneška', () => {
    // V Praze už je středa 0:30, v UTC ještě úterý.
    vi.useFakeTimers({ now: new Date('2026-11-24T23:30:00Z') })

    expect(createDateZone('Europe/Prague').periodDays('today').to).toBe('2026-11-25')

    vi.useRealTimers()
})

it('pozná období', () => {
    expect(isDatePeriod('this-week')).toBe(true)
    expect(isDatePeriod('2026-11-25')).toBe(false)
})
