import { periodDays, type DatePeriod, type DaySpan } from './period'
import {
    addDays,
    formatIsoDate,
    parseIsoDate,
    plainKey,
    withTime,
    type IsoDate,
    type IsoDateTime,
    type PlainDateTime,
} from './plain'
import {
    assertTimeZone,
    DEFAULT_TIME_ZONE,
    formatInstantInZone,
    parseIsoDateTime,
    wallTimeAt,
    zonedInstant,
} from './zone'

/** Polootevřený rozsah okamžiků: `start <= t < end`. `null` = bez omezení z té strany. */
export type InstantRange = {
    start: Date | null
    end: Date | null
}

export type DateZoneOptions = {
    /** Jazyk formátování (`formatDate`, `formatDateTime`). Výchozí `cs-CZ`. */
    locale?: string
}

/**
 * Datum a čas v jedné časové zóně (zóně webu). Projekt si ji vytvoří jednou
 * a používá všude, kde převádí okamžik na den nebo zpět, počítá „dnes“
 * nebo formátuje.
 */
export type DateZone = {
    /** Zóna IANA, např. `Europe/Prague`. */
    readonly timeZone: string
    /** Teď jako čas na zdi v zóně. */
    now: () => PlainDateTime
    /** Dnešní datum v zóně. */
    today: () => IsoDate
    /** Den, do kterého okamžik v zóně patří (23:30 UTC 14. 3. je v Praze `2027-03-15`). */
    toIsoDate: (instant: Date) => IsoDate
    /** Okamžik jako ISO s offsetem zóny (`2027-03-15T09:30:00+01:00`), např. pro pole formuláře. */
    toIsoDateTime: (instant: Date) => IsoDateTime
    /** Okamžik, kdy v zóně den začíná (půlnoc, ve dnech přechodu času s jiným offsetem). */
    startOfDay: (date: IsoDate) => Date
    /**
     * Celé dny `from`–`to` (oba včetně) jako polootevřený rozsah okamžiků:
     * `start` = začátek `from`, `end` = začátek dne po `to`. Pro dotaz
     * `gte(col, start)` a `lt(col, end)`. Chybějící strana je `null`.
     */
    dayRange: (from?: IsoDate | null, to?: IsoDate | null) => InstantRange
    /** Dny období vzhledem k dnešku v zóně (`this-week` → pondělí až neděle), pro `dayRange`. */
    periodDays: (period: DatePeriod) => DaySpan
    /**
     * Okamžik z hodnoty formuláře: ISO s offsetem nebo `Z` přesně, datum s časem
     * bez zóny jako čas na zdi v zóně, samotné datum jako začátek dne v zóně.
     * Neplatná hodnota vyhodí `RangeError`.
     */
    toInstant: (value: IsoDate | IsoDateTime) => Date
    /** Datum pro člověka (`15. 3. 2027`). Okamžik se ukáže jako den v zóně, ISO datum beze změny. */
    formatDate: (value: Date | IsoDate, options?: Intl.DateTimeFormatOptions) => string
    /** Datum a čas pro člověka v zóně (`15. 3. 2027 9:30`). */
    formatDateTime: (value: Date | IsoDateTime, options?: Intl.DateTimeFormatOptions) => string
    /** Datum s názvem měsíce (`15. března 2027`). */
    formatLongDate: (value: Date | IsoDate) => string
    /** Datum s názvem měsíce a čas v zóně (`15. března 2027 v 9:30`). */
    formatLongDateTime: (value: Date | IsoDateTime) => string
    /**
     * Čas relativně k `now` (`před 5 minutami`, `včera`, `před 3 měsíci`). Bere uplynulý čas, ne
     * kalendářní dny, a zaokrouhluje dolů: 47 hodin je `včera`, ne `předevčírem`.
     */
    formatRelative: (value: Date, now?: Date) => string
}

/** Od největší jednotky: první, do které se rozdíl vejde aspoň jednou. */
const RELATIVE_UNITS: readonly (readonly [Intl.RelativeTimeFormatUnit, number])[] = [
    ['year', 365 * 24 * 60 * 60],
    ['month', 30 * 24 * 60 * 60],
    ['day', 24 * 60 * 60],
    ['hour', 60 * 60],
    ['minute', 60],
]

const DATE_OPTIONS: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
}

const DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = {
    ...DATE_OPTIONS,
    hour: 'numeric',
    minute: '2-digit',
}

const LONG_DATE_OPTIONS: Intl.DateTimeFormatOptions = { dateStyle: 'long' }

const LONG_DATE_TIME_OPTIONS: Intl.DateTimeFormatOptions = { dateStyle: 'long', timeStyle: 'short' }

/**
 * Datum a čas v zóně `timeZone` (výchozí `Europe/Prague`). Neplatná zóna vyhodí
 * `RangeError` hned tady.
 *
 * ```ts
 * // lib/date.ts v aplikaci
 * export const siteDate = createDateZone('Europe/Prague')
 *
 * siteDate.toIsoDateTime(recipe.publishedAt) // '2027-03-15T09:30:00+01:00'
 * siteDate.dayRange('2027-03-01', '2027-03-31') // { start, end } pro filtr výpisu
 * ```
 */
export const createDateZone = (
    timeZone: string = DEFAULT_TIME_ZONE,
    { locale = 'cs-CZ' }: DateZoneOptions = {},
): DateZone => {
    assertTimeZone(timeZone)

    // `Intl.DateTimeFormat` je drahý na založení, každá kombinace zóny a voleb se vytvoří jednou.
    const formatters = new Map<string, Intl.DateTimeFormat>()

    const formatter = (zone: string, options: Intl.DateTimeFormatOptions) => {
        const key = `${zone}|${JSON.stringify(options)}`
        const cached = formatters.get(key)

        if (cached) {
            return cached
        }

        const created = new Intl.DateTimeFormat(locale, { ...options, timeZone: zone })

        formatters.set(key, created)

        return created
    }

    const relativeFormatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })

    const formatRelative: DateZone['formatRelative'] = (value, now = new Date()) => {
        const seconds = (value.getTime() - now.getTime()) / 1000
        const match = RELATIVE_UNITS.find(([, size]) => Math.abs(seconds) >= size)

        if (!match) {
            return relativeFormatter.format(0, 'second')
        }

        const [unit, size] = match

        return relativeFormatter.format(Math.trunc(seconds / size), unit)
    }

    const startOfDay = (date: IsoDate) => {
        const p = parseIsoDate(date)

        if (!p) {
            throw new RangeError(`Neplatné ISO datum: ${date}`)
        }

        return new Date(zonedInstant(withTime(p, { hours: 0, minutes: 0 }), timeZone))
    }

    const toIsoDate = (instant: Date) => formatIsoDate(wallTimeAt(instant, timeZone))

    const today = () => toIsoDate(new Date())

    const formatDate: DateZone['formatDate'] = (value, options = DATE_OPTIONS) => {
        if (typeof value === 'string') {
            const p = parseIsoDate(value)

            if (!p) {
                throw new RangeError(`Neplatné ISO datum: ${value}`)
            }

            // Den bez zóny: UTC půlnoc čtená v UTC, žádný posun
            return formatter('UTC', options).format(new Date(plainKey(p)))
        }

        return formatter(timeZone, options).format(value)
    }

    const formatDateTime: DateZone['formatDateTime'] = (value, options = DATE_TIME_OPTIONS) => {
        const instant = typeof value === 'string' ? new Date(value) : value

        if (Number.isNaN(instant.getTime())) {
            throw new RangeError(`Neplatné ISO datum s časem: ${String(value)}`)
        }

        return formatter(timeZone, options).format(instant)
    }

    const toInstant: DateZone['toInstant'] = value => {
        if (parseIsoDate(value)) {
            return startOfDay(value)
        }

        const zoned = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value)
        const p = parseIsoDateTime(value, timeZone)

        if (!p) {
            throw new RangeError(`Neplatné ISO datum s časem: ${value}`)
        }

        return zoned ? new Date(value) : new Date(zonedInstant(p, timeZone))
    }

    return {
        timeZone,
        now: () => wallTimeAt(Date.now(), timeZone),
        today,
        toIsoDate,
        toIsoDateTime: instant => formatInstantInZone(instant, timeZone),
        startOfDay,
        dayRange: (from, to) => ({
            start: from ? startOfDay(from) : null,
            end: to ? startOfDay(addDays(to, 1)) : null,
        }),
        periodDays: period => periodDays(period, today()),
        toInstant,
        formatDate,
        formatDateTime,
        formatLongDate: value => formatDate(value, LONG_DATE_OPTIONS),
        formatLongDateTime: value => formatDateTime(value, LONG_DATE_TIME_OPTIONS),
        formatRelative,
    }
}
