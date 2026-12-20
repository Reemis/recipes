import 'server-only'

import {
    and,
    eq,
    gt,
    gte,
    inArray,
    isNotNull,
    isNull,
    lt,
    lte,
    notInArray,
    or,
    sql,
    type PgColumn,
    type SQL,
} from '@repo/db'

import { siteDate } from '@/lib/date'

import { getTermQueries } from './client-filter'
import { parseDayBounds, parseDays } from './days'
import { parseNumberValue } from './number'
import { getCompleteTokens } from './tokens'
import type { Token } from './types'

const isNegated = (operator: string | null) => operator === '!=' || operator === '!||'

/**
 * Podmínky tokenů typu `type` nad SQL výrazem, který není přímý sloupec (odvozený stav).
 * Hodnoty mimo `allowed` se zahodí, token bez platné hodnoty nefiltruje.
 */
export const buildExpressionConditions = (
    tokens: readonly Token[],
    type: string,
    expression: SQL,
    allowed: readonly string[],
): SQL[] =>
    tokens.flatMap(({ type: tokenType, operator, value }) => {
        const values = [value].flat().filter(item => allowed.includes(item))
        const isIncluded = operator === '=' || operator === '||'

        if (tokenType !== type || values.length === 0 || (!isIncluded && !isNegated(operator))) {
            return []
        }

        return [isIncluded ? inArray(expression, values) : notInArray(expression, values)]
    })

/**
 * Podmínky tokenů typu `type` nad polem hodnot (`text[]` nebo `ARRAY(…)` z vazební tabulky),
 * stejné chování jako `matchMultiSelect`. NULL se bere jako prázdné pole.
 */
export const buildArrayConditions = (
    tokens: readonly Token[],
    type: string,
    array: SQL,
    isAllowed: (value: string) => boolean,
): SQL[] => {
    const values = sql`coalesce(${array}, '{}'::text[])`

    return tokens.flatMap(({ type: tokenType, operator, value }) => {
        if (tokenType !== type) {
            return []
        }

        if (operator === 'is-set') {
            return [sql`cardinality(${values}) > 0`]
        }

        if (operator === 'is-empty') {
            return [sql`cardinality(${values}) = 0`]
        }

        const wanted = [value].flat().filter(isAllowed)

        if (wanted.length === 0) {
            return []
        }

        const list = sql`array[${sql.join(
            wanted.map(item => sql`${item}`),
            sql`, `,
        )}]::text[]`

        if (operator === '&&') {
            return [sql`${values} @> ${list}`]
        }

        return [isNegated(operator) ? sql`not (${values} && ${list})` : sql`${values} && ${list}`]
    })
}
export type ServerFilterConfig = {
    /** Sloupec podle typu tokenu, typ bez sloupce se nefiltruje. */
    columns: Record<string, { column: PgColumn; type: 'string' | 'number' | 'date' }>
    /** Sloupce, ve kterých hledá `term`. */
    termColumns?: readonly PgColumn[]
}

/** Negace zahrnují i NULL, stejně jako filtrování na klientovi. */
const buildListCondition = (
    column: PgColumn,
    operator: string | null,
    values: readonly (string | number)[],
) =>
    isNegated(operator)
        ? or(notInArray(column, [...values]), isNull(column))
        : inArray(column, [...values])

const buildNumberCondition = (column: PgColumn, { operator, value }: Token) => {
    const values = [value]
        .flat()
        .map(parseNumberValue)
        .filter(item => item !== null)
    const [first] = values

    if (first === undefined) {
        return undefined
    }

    switch (operator) {
        case '<':
            return lt(column, first)
        case '<=':
            return lte(column, first)
        case '>':
            return gt(column, first)
        case '>=':
            return gte(column, first)
        case '><':
            return values.length === 2
                ? and(gte(column, Math.min(...values)), lte(column, Math.max(...values)))
                : undefined
        default:
            return buildListCondition(column, operator, values)
    }
}

const buildDayCondition = (column: PgColumn, operator: string | null, value: string) => {
    const span = parseDays(value)

    if (!span) {
        return undefined
    }

    const { start, end } = siteDate.dayRange(span.from, span.to)

    if (!end) {
        return undefined
    }

    if (!start) {
        return lt(column, end)
    }

    switch (operator) {
        case '!=':
            return or(lt(column, start), gte(column, end), isNull(column))
        case '<':
            return lt(column, start)
        case '>':
            return gte(column, end)
        default:
            return and(gte(column, start), lt(column, end))
    }
}

const buildDateCondition = (column: PgColumn, { operator, value }: Token) => {
    if (operator === '><') {
        const bounds = parseDayBounds(value)
        const { start, end } = siteDate.dayRange(bounds?.from, bounds?.to)

        return start && end ? and(gte(column, start), lt(column, end)) : undefined
    }

    return Array.isArray(value)
        ? or(...value.map(item => buildDayCondition(column, '=', item)))
        : buildDayCondition(column, operator, value)
}

const buildTokenCondition = (token: Token, { columns }: ServerFilterConfig) => {
    const config = columns[token.type]

    if (!config) {
        return undefined
    }

    const { column, type } = config

    if (token.operator === 'is-set') {
        return isNotNull(column)
    }

    if (token.operator === 'is-empty') {
        return isNull(column)
    }

    if (type === 'date') {
        return buildDateCondition(column, token)
    }

    if (type === 'number') {
        return buildNumberCondition(column, token)
    }

    return token.operator === '=' && typeof token.value === 'string'
        ? eq(column, token.value)
        : buildListCondition(column, token.operator, [token.value].flat())
}

/** Výraz kdekoliv v textu bez ohledu na diakritiku, zástupné znaky LIKE se berou doslova. */
const buildTermCondition = (term: string, columns: readonly PgColumn[]) => {
    const pattern = `%${term.replace(/[\\%_]/g, '\\$&')}%`

    return or(...columns.map(column => sql`unaccent(${column}) ilike ${pattern}`))
}

/** Podmínky WHERE z tokenů, výsledek odpovídá `filterData` na klientovi. */
export const buildFilterConditions = (
    tokens: readonly Token[],
    config: ServerFilterConfig,
): SQL[] => {
    const { termColumns = [] } = config

    return [
        ...getTermQueries(tokens).map(term => buildTermCondition(term, termColumns)),
        ...getCompleteTokens(tokens)
            .filter(token => token.type !== 'term')
            .map(token => buildTokenCondition(token, config)),
    ].filter(condition => condition !== undefined)
}
