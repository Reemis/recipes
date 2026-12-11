/**
 * Datum a čas „na zdi“ bez zóny. Nic tady nepracuje s `Date` v zóně procesu:
 * UTC slouží jen jako číselná osa pro porovnání a přičítání dní.
 */

/** Kalendářní datum `YYYY-MM-DD` (např. `2027-03-15`). Den bez času a bez zóny. */
export type IsoDate = string

/**
 * Okamžik jako ISO string s offsetem nebo `Z` (např. `2027-03-15T09:30:00+01:00`).
 * `new Date(value)` z něj dá vždy stejný okamžik, nezávisle na zóně procesu.
 */
export type IsoDateTime = string

/** Den v kalendáři. `month` je 1–12. */
export type PlainDate = {
    year: number
    month: number
    day: number
}

export type TimeOfDay = {
    hours: number
    minutes: number
}

/**
 * Datum a čas „na zdi“ (bez vazby na zónu ani na okamžik), s přesností na minuty.
 * Okamžik z něj vznikne až se zónou (`zonedInstant`).
 */
export type PlainDateTime = PlainDate & TimeOfDay

export const pad = (n: number, length = 2) => String(n).padStart(length, '0')

/** Počet milisekund pro porovnání a rovnost (UTC jen jako číselná osa, ne zóna). */
export const plainKey = (p: PlainDate & Partial<TimeOfDay>) => {
    const date = new Date(0)

    // setUTCFullYear kvůli rokům < 100, které Date.UTC posune do 19xx
    date.setUTCFullYear(p.year, p.month - 1, p.day)
    date.setUTCHours(p.hours ?? 0, p.minutes ?? 0, 0, 0)

    return date.getTime()
}

/** Opak `plainKey`. */
export const fromPlainKey = (key: number): PlainDateTime => {
    const date = new Date(key)

    return {
        year: date.getUTCFullYear(),
        month: date.getUTCMonth() + 1,
        day: date.getUTCDate(),
        hours: date.getUTCHours(),
        minutes: date.getUTCMinutes(),
    }
}

/** Datum ze složek, nebo `null`, když neexistuje (31. 2., 24:00…). Přetečení nedoplňuje. */
export const plainDateTime = (
    year: number,
    month: number,
    day: number,
    hours = 0,
    minutes = 0,
): PlainDateTime | null => {
    if (![year, month, day, hours, minutes].every(Number.isInteger)) {
        return null
    }

    if (year < 1 || month < 1 || month > 12 || day < 1 || hours > 23 || minutes > 59) {
        return null
    }

    if (hours < 0 || minutes < 0) {
        return null
    }

    const p = { year, month, day, hours, minutes }
    const back = fromPlainKey(plainKey(p))

    return back.day === day && back.month === month ? p : null
}

/** Den z `p` a čas z `time`. */
export const withTime = (p: PlainDate, time: TimeOfDay): PlainDateTime => ({
    year: p.year,
    month: p.month,
    day: p.day,
    hours: time.hours,
    minutes: time.minutes,
})

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/** ISO datum (`2027-03-15`) ze dne. */
export const formatIsoDate = (p: PlainDate): IsoDate =>
    `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}`

/** Den z ISO data, nebo `null`, když to platné ISO datum není (`2027-02-30`, `15.03.2027`). */
export const parseIsoDate = (value: string | null | undefined): PlainDate | null => {
    const match = value ? ISO_DATE.exec(value) : null

    if (!match) {
        return null
    }

    const p = plainDateTime(Number(match[1]), Number(match[2]), Number(match[3]))

    return p && { year: p.year, month: p.month, day: p.day }
}

/** Je hodnota platné ISO datum `YYYY-MM-DD`? */
export const isIsoDate = (value: unknown): value is IsoDate =>
    typeof value === 'string' && parseIsoDate(value) !== null

/**
 * Datum posunuté o `days` dní (i záporně), přes konce měsíců a roků. Kalendářní
 * výpočet bez zóny: přechod na letní čas na něj nemá vliv.
 */
export const addDays = (date: IsoDate, days: number): IsoDate => {
    const p = parseIsoDate(date)

    if (!p) {
        throw new RangeError(`Neplatné ISO datum: ${date}`)
    }

    return formatIsoDate(fromPlainKey(plainKey(p) + days * 86_400_000))
}

/** Porovnání dvou ISO dat pro `sort`: záporné, nula, nebo kladné. */
export const compareIsoDates = (a: IsoDate, b: IsoDate) => {
    // ISO tvar se stejnou délkou se řadí jako text
    if (a === b) {
        return 0
    }

    return a < b ? -1 : 1
}
