/**
 * Převody mezi okamžikem a časem na zdi v časové zóně IANA. Jen `Intl`, bez
 * date-fns a bez zóny procesu: stejný výsledek na serveru v UTC, v prohlížeči
 * v New Yorku i v testech.
 */

import {
    formatIsoDate,
    pad,
    plainDateTime,
    plainKey,
    type IsoDateTime,
    type PlainDateTime,
} from './plain'

/** Zóna, ve které aplikace počítají čas, když projekt nezadá jinou. */
export const DEFAULT_TIME_ZONE = 'Europe/Prague'

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

const zoneFormatters = new Map<string, Intl.DateTimeFormat>()

const zoneFormatter = (timeZone: string) => {
    const cached = zoneFormatters.get(timeZone)

    if (cached) {
        return cached
    }

    const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
    })

    zoneFormatters.set(timeZone, formatter)

    return formatter
}

/**
 * Ověří, že zóna existuje. Neplatná zóna (`Europe/Praha`) vyhodí `RangeError`,
 * takže se chyba v konfiguraci projeví hned, ne až u prvního data.
 */
export const assertTimeZone = (timeZone: string) => {
    zoneFormatter(timeZone)
}

const toMs = (instant: number | Date) => (typeof instant === 'number' ? instant : instant.getTime())

/** Čas na zdi v zóně `timeZone` v daném okamžiku. */
export const wallTimeAt = (instant: number | Date, timeZone: string): PlainDateTime => {
    const parts: Partial<Record<Intl.DateTimeFormatPartTypes, number>> = {}

    for (const part of zoneFormatter(timeZone).formatToParts(new Date(toMs(instant)))) {
        if (part.type !== 'literal') {
            parts[part.type] = Number(part.value)
        }
    }

    return {
        year: parts.year ?? 0,
        month: parts.month ?? 0,
        day: parts.day ?? 0,
        hours: parts.hour ?? 0,
        minutes: parts.minute ?? 0,
    }
}

/** Offset zóny v minutách v daném okamžiku (Praha v zimě +60, v létě +120, New York −300). */
export const zoneOffsetMinutes = (instant: number | Date, timeZone: string) => {
    const minute = Math.floor(toMs(instant) / MINUTE) * MINUTE

    return Math.round((plainKey(wallTimeAt(minute, timeZone)) - minute) / MINUTE)
}

/**
 * Okamžik (ms od epochy), kdy je v zóně `timeZone` na zdi čas `p`. Offset se
 * bere z cílového data, ne z aktuálního okamžiku. Jako Temporal
 * (`disambiguation: 'compatible'`): čas, který při přechodu na letní čas
 * neexistuje (Praha 28. 3. 2027 2:30), se posune dopředu o délku mezery (3:30),
 * dvojznačný čas při přechodu zpět (31. 10. 2027 2:30) dostane dřívější okamžik.
 */
export const zonedInstant = (p: PlainDateTime, timeZone: string) => {
    const wall = plainKey(p)
    const before = zoneOffsetMinutes(wall - DAY, timeZone)
    const after = zoneOffsetMinutes(wall + DAY, timeZone)
    const matching = [...new Set([before, after])]
        .map(offset => wall - offset * MINUTE)
        .filter(instant => plainKey(wallTimeAt(instant, timeZone)) === wall)

    if (matching.length > 0) {
        return Math.min(...matching)
    }

    return wall - before * MINUTE
}

/** Čas, jak ho zóna opravdu ukáže (neexistující čas při přechodu na letní posunutý). */
export const normalizeWallTime = (p: PlainDateTime, timeZone: string) =>
    wallTimeAt(zonedInstant(p, timeZone), timeZone)

const formatOffset = (offsetMinutes: number) => {
    const sign = offsetMinutes < 0 ? '-' : '+'
    const abs = Math.abs(offsetMinutes)

    return `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
}

/**
 * Okamžik jako ISO s offsetem zóny platným v ten okamžik
 * (`2027-03-15T09:30:00+01:00`, v létě `+02:00`). Sekundy zůstanou, milisekundy
 * se zahodí.
 */
export const formatInstantInZone = (instant: number | Date, timeZone: string): IsoDateTime => {
    const ms = Math.floor(toMs(instant) / 1000) * 1000
    const offset = zoneOffsetMinutes(ms, timeZone)
    // Posunutý okamžik čtený v UTC = čas na zdi včetně sekund
    const wall = new Date(ms + offset * MINUTE)
    const date = formatIsoDate({
        year: wall.getUTCFullYear(),
        month: wall.getUTCMonth() + 1,
        day: wall.getUTCDate(),
    })
    const time = `${pad(wall.getUTCHours())}:${pad(wall.getUTCMinutes())}:${pad(wall.getUTCSeconds())}`

    return `${date}T${time}${formatOffset(offset)}`
}

/**
 * Čas na zdi v zóně jako ISO s offsetem (`2027-03-15T09:30:00+01:00`). Offset
 * platí pro cílové datum, neexistující čas se posune jako u `zonedInstant`.
 */
export const formatIsoDateTime = (p: PlainDateTime, timeZone: string): IsoDateTime =>
    formatInstantInZone(zonedInstant(p, timeZone), timeZone)

const ISO_LOCAL_DATETIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/
const ISO_ZONED_DATETIME =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/

/**
 * Datum s časem jako čas na zdi v zóně `timeZone`, nebo `null`, když to ISO
 * datum s časem není. Čas se zónou (`…Z`, `…+02:00`) je okamžik převedený do
 * zóny, čas bez zóny (`2027-03-15T09:30`) je čas na zdi v zóně. Den bez času
 * nepřijme, na to je `parseIsoDate`.
 */
export const parseIsoDateTime = (
    value: string | null | undefined,
    timeZone: string,
): PlainDateTime | null => {
    if (!value) {
        return null
    }

    const local = ISO_LOCAL_DATETIME.exec(value)

    if (local) {
        return plainDateTime(
            Number(local[1]),
            Number(local[2]),
            Number(local[3]),
            Number(local[4]),
            Number(local[5]),
        )
    }

    if (ISO_ZONED_DATETIME.test(value)) {
        const instant = Date.parse(value)

        return Number.isNaN(instant) ? null : wallTimeAt(instant, timeZone)
    }

    return null
}

/** Je hodnota ISO okamžik s offsetem nebo `Z`, který jde předat do `new Date()`? */
export const isIsoDateTime = (value: unknown): value is IsoDateTime =>
    typeof value === 'string' &&
    ISO_ZONED_DATETIME.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    // Date.parse u některých enginů přetéká (31. 2. → 3. 3.), proto kontrola dne
    parseIsoDateTime(value.slice(0, 16), 'UTC') !== null
