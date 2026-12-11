/**
 * Zod schémata pro hodnoty data z formulářů (ISO stringy). Na `z.coerce.date()` nespoléhej:
 * `new Date('2027-03-15')` je UTC půlnoc a `new Date('2027-03-15T09:30')` čas v zóně procesu.
 */

import * as z from 'zod'

import { isIsoDate } from './plain'
import { isIsoDateTime } from './zone'

/** Kalendářní datum `YYYY-MM-DD`, zůstane stringem. Odmítne neexistující den (`2027-02-30`). */
export const isoDateSchema = z.string().refine(isIsoDate, { error: 'Neplatné datum' })

/** Okamžik jako ISO s offsetem nebo `Z` (`2027-03-15T09:30:00+01:00`), zůstane stringem. */
export const isoDateTimeSchema = z.string().refine(isIsoDateTime, { error: 'Neplatné datum a čas' })

/**
 * Okamžik jako `Date`: ISO s offsetem nebo `Z` převede přes `new Date()`, `Date`
 * (server action ho přenese nativně) nechá být. Čas bez zóny odmítne.
 */
export const instantSchema = z.union([
    z.date(),
    isoDateTimeSchema.transform(value => new Date(value)),
])
