import { addDays, formatIsoDate, fromPlainKey, parseIsoDate, plainKey, type IsoDate } from './plain'

export const DATE_PERIODS = [
    'today',
    'yesterday',
    'tomorrow',
    'this-week',
    'last-week',
    'last-7-days',
    'last-30-days',
    'this-month',
    'last-month',
    'this-quarter',
    'last-quarter',
    'this-year',
    'last-year',
    'past',
] as const

export type DatePeriod = (typeof DATE_PERIODS)[number]

/** Dny od–do, oba včetně. `from` je `null` jen u `past` (vše před dneškem). */
export type DaySpan = { from: IsoDate | null; to: IsoDate }

export const isDatePeriod = (value: unknown): value is DatePeriod =>
    DATE_PERIODS.some(period => period === value)

/** Období vzhledem ke dni `today`. Týden začíná pondělím. */
export const periodDays = (period: DatePeriod, today: IsoDate): DaySpan => {
    const p = parseIsoDate(today)

    if (!p) {
        throw new RangeError(`Neplatné ISO datum: ${today}`)
    }

    const monday = addDays(today, -((new Date(plainKey(p)).getUTCDay() + 6) % 7))
    const quarterStart = p.month - ((p.month - 1) % 3)

    /** `count` celých měsíců od `month`, ten smí přetéct do sousedního roku. */
    const months = (month: number, count: number): DaySpan => {
        const first = (value: number) =>
            formatIsoDate(fromPlainKey(plainKey({ year: p.year, month: value, day: 1 })))

        return { from: first(month), to: addDays(first(month + count), -1) }
    }

    switch (period) {
        case 'today':
            return { from: today, to: today }
        case 'yesterday':
            return { from: addDays(today, -1), to: addDays(today, -1) }
        case 'tomorrow':
            return { from: addDays(today, 1), to: addDays(today, 1) }
        case 'this-week':
            return { from: monday, to: addDays(monday, 6) }
        case 'last-week':
            return { from: addDays(monday, -7), to: addDays(monday, -1) }
        case 'last-7-days':
            return { from: addDays(today, -6), to: today }
        case 'last-30-days':
            return { from: addDays(today, -29), to: today }
        case 'this-month':
            return months(p.month, 1)
        case 'last-month':
            return months(p.month - 1, 1)
        case 'this-quarter':
            return months(quarterStart, 3)
        case 'last-quarter':
            return months(quarterStart - 3, 3)
        case 'this-year':
            return months(1, 12)
        case 'last-year':
            return months(-11, 12)
        case 'past':
            return { from: null, to: addDays(today, -1) }
    }
}
