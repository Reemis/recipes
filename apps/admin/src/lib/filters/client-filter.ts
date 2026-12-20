import { siteDate } from '@/lib/date'
import { toSearchText } from '@/lib/search'

import { parseDayBounds, parseDays } from './days'
import { parseNumberValue } from './number'
import { getCompleteTokens } from './tokens'
import type { Token } from './types'

export type ClientFilterConfig<Item> = {
    /** Porovnání podle typu tokenu, typ bez něj se nefiltruje. */
    matchers: Record<string, (item: Item, token: Token) => boolean>
    /** Texty záznamu, ve kterých hledá `term`. */
    getSearchTexts?: (item: Item) => readonly (string | null | undefined)[]
}

/** Záznam s jednou hodnotou. Prázdná hodnota projde jen negací, stejně jako na serveru. */
export const matchValue = (
    itemValue: string | null | undefined,
    { operator, value }: Token,
): boolean => {
    const current = itemValue ?? ''
    const isIncluded = [value].flat().includes(current)

    switch (operator) {
        case '=':
        case '||':
        case '&&':
            return isIncluded
        case '!=':
        case '!||':
            return !isIncluded
        case 'is-set':
            return current !== ''
        case 'is-empty':
            return current === ''
        default:
            return true
    }
}

/** Záznam s více hodnotami (štítky, kategorie). */
export const matchMultiSelect = (
    itemValues: readonly string[],
    { operator, value }: Token,
): boolean => {
    const wanted = [value].flat()

    switch (operator) {
        case '=':
        case '||':
            return wanted.some(item => itemValues.includes(item))
        case '&&':
            return wanted.every(item => itemValues.includes(item))
        case '!=':
        case '!||':
            return !wanted.some(item => itemValues.includes(item))
        case 'is-set':
            return itemValues.length > 0
        case 'is-empty':
            return itemValues.length === 0
        default:
            return true
    }
}

/** Číslo nebo jeho textový zápis z databáze. Neplatná hodnota tokenu nefiltruje. */
export const matchNumber = (
    itemValue: number | string | null | undefined,
    { operator, value }: Token,
): boolean => {
    const current = parseNumberValue(itemValue)

    if (operator === 'is-set' || operator === 'is-empty') {
        return (current !== null) === (operator === 'is-set')
    }

    if (current === null) {
        return operator === '!=' || operator === '!||'
    }

    const targets = [value]
        .flat()
        .map(parseNumberValue)
        .filter(target => target !== null)
    const [first, second] = targets

    if (first === undefined || (operator === '><' && second === undefined)) {
        return true
    }

    switch (operator) {
        case '=':
        case '||':
            return targets.includes(current)
        case '!=':
        case '!||':
            return !targets.includes(current)
        case '<':
            return current < first
        case '<=':
            return current <= first
        case '>':
            return current > first
        case '>=':
            return current >= first
        case '><':
            return current >= Math.min(...targets) && current <= Math.max(...targets)
        default:
            return true
    }
}

const matchDay = (day: string, operator: string | null, value: string) => {
    const span = parseDays(value)

    if (!span) {
        return true
    }

    const { from, to } = span
    const isInside = (from === null || day >= from) && day <= to

    if (from === null) {
        return isInside
    }

    switch (operator) {
        case '!=':
            return !isInside
        case '<':
            return day < from
        case '>':
            return day > to
        default:
            return isInside
    }
}

/** Porovnává kalendářní dny v zóně aplikace, ne okamžiky. */
export const matchDate = (
    itemValue: Date | null | undefined,
    { operator, value }: Token,
): boolean => {
    if (operator === 'is-set' || operator === 'is-empty') {
        return Boolean(itemValue) === (operator === 'is-set')
    }

    if (!itemValue) {
        return operator === '!='
    }

    const day = siteDate.toIsoDate(itemValue)

    if (operator === '><') {
        const bounds = parseDayBounds(value)

        return !bounds?.from || (day >= bounds.from && day <= bounds.to)
    }

    return Array.isArray(value)
        ? value.some(item => matchDay(day, '=', item))
        : matchDay(day, operator, value)
}

/** Hledané výrazy z hotových tokenů, sjednocené přes `toSearchText` a bez opakování. */
export const getTermQueries = (tokens: readonly Token[]) => [
    ...new Set(
        getCompleteTokens(tokens)
            .filter(token => token.type === 'term')
            .map(token => toSearchText([token.value].flat().join(' '))),
    ),
]

export const matchTerm = <Item>(item: Item, term: string, config: ClientFilterConfig<Item>) =>
    (config.getSearchTexts?.(item) ?? []).some(text => toSearchText(text ?? '').includes(term))

/**
 * Záznamy, které odpovídají všem hotovým tokenům. `isServerHit` doplní shodu výrazu o záznamy
 * nalezené na serveru.
 */
export const filterData = <Item>(
    data: readonly Item[],
    tokens: readonly Token[],
    config: ClientFilterConfig<Item>,
    isServerHit: (item: Item, term: string) => boolean = () => false,
): Item[] => {
    const terms = getTermQueries(tokens)
    const conditions = getCompleteTokens(tokens).filter(token => token.type !== 'term')

    return data.filter(
        item =>
            terms.every(term => matchTerm(item, term, config) || isServerHit(item, term)) &&
            conditions.every(token => config.matchers[token.type]?.(item, token) ?? true),
    )
}
