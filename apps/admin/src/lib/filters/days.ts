import { isDatePeriod, isIsoDate, type DaySpan } from '@repo/date'

import { siteDate } from '@/lib/date'

/** Hodnota tokenu (období nebo `2026-12-24`) jako dny od–do včetně, neznámá na `null`. */
export const parseDays = (value: string): DaySpan | null => {
    if (isDatePeriod(value)) {
        return siteDate.periodDays(value)
    }

    return isIsoDate(value) ? { from: value, to: value } : null
}

/** Rozsah „mezi“ ze dvou dnů v libovolném pořadí. */
export const parseDayBounds = (value: string | string[]): DaySpan | null => {
    const [from, to] = Array.isArray(value) ? value.filter(isIsoDate).sort() : []

    return from && to ? { from, to } : null
}
